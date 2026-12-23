-- Pneu Privilège — faturas, pagamentos, receitas/despesas e espaço do cliente.
-- Tudo acessível só por administradores (RLS + is_admin()); o cliente lê apenas as próprias faturas EMITIDAS/PAGAS,
-- identificado pelo e-mail do login (link mágico do Supabase Auth). Valores sempre em centavos (inteiros).

create table public.invoice_settings (
  id boolean primary key default true check (id),                 -- linha única
  legal_name text not null default '',
  trade_name text not null default 'Pneu Privilège',
  address text not null default '',
  phone text not null default '',
  email text not null default '',
  neq text not null default '',
  gst_number text not null default '',
  qst_number text not null default '',
  tax_registered boolean not null default false,                  -- false = « petit fournisseur non inscrit »
  gst_rate_milli integer not null default 5000 check (gst_rate_milli between 0 and 30000),   -- 5,000 %
  qst_rate_milli integer not null default 9975 check (qst_rate_milli between 0 and 30000),   -- 9,975 %
  footer_note text not null default 'Merci de votre confiance !',
  updated_at timestamptz not null default now()
);
insert into public.invoice_settings (id) values (true);

create table public.invoice_counters (year integer primary key, last integer not null default 0);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text unique,                                              -- AAAA-NNNN, atribuído ao aprovar/emitir
  status text not null default 'draft' check (status in ('draft', 'issued', 'paid', 'void')),
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  customer_email text check (customer_email is null or customer_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  customer_address text not null default '' check (char_length(customer_address) <= 300),
  vehicle text not null default '' check (char_length(vehicle) <= 200),
  notes text not null default '' check (char_length(notes) <= 1000),
  issued_on date,
  issued_at timestamptz,
  tax_registered boolean not null default false,
  gst_rate_milli integer not null default 0,
  qst_rate_milli integer not null default 0,
  subtotal_cents integer not null default 0,
  gst_cents integer not null default 0,
  qst_cents integer not null default 0,
  total_cents integer not null default 0,
  paid_cents integer not null default 0,
  issuer jsonb,                                                    -- retrato do emissor no momento da emissão (imutável)
  created_at timestamptz not null default now(),
  check (subtotal_cents >= 0 and total_cents >= 0)
);
create index invoices_email_idx on public.invoices (lower(customer_email));

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  position integer not null,
  description text not null check (char_length(description) between 1 and 300),
  qty integer not null default 1 check (qty between 1 and 1000),
  unit_cents integer not null,                                     -- pode ser negativo (desconto)
  line_cents integer not null
);
create index invoice_items_inv_idx on public.invoice_items (invoice_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete restrict,
  amount_cents integer not null check (amount_cents > 0),
  method text not null check (method in ('cash', 'etransfer', 'card', 'cheque', 'other')),
  paid_on date not null,
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);

create table public.ledger_entries (                               -- outras receitas e despesas (pneus comprados, gasolina, ferramentas…)
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('income', 'expense')),
  occurred_on date not null,
  category text not null check (char_length(category) between 1 and 60),
  description text not null default '' check (char_length(description) <= 300),
  amount_cents integer not null check (amount_cents > 0),          -- total pago/recebido, impostos incluídos
  gst_cents integer not null default 0 check (gst_cents >= 0),
  qst_cents integer not null default 0 check (qst_cents >= 0),
  created_at timestamptz not null default now()
);

alter table public.invoice_settings enable row level security;
alter table public.invoice_counters enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;
alter table public.ledger_entries enable row level security;
revoke all on public.invoice_settings, public.invoice_counters, public.invoices, public.invoice_items, public.payments, public.ledger_entries from anon, authenticated;

-- E-mail do login atual (claim `email` do JWT do Supabase Auth).
create or replace function public.auth_email() returns text language sql stable as
$$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;
revoke all on function public.auth_email() from public, anon;
grant execute on function public.auth_email() to authenticated;

grant select on public.invoice_settings, public.invoices, public.invoice_items, public.payments, public.ledger_entries to authenticated;
create policy settings_admin_read on public.invoice_settings for select to authenticated using (public.is_admin());
create policy invoices_admin_read on public.invoices for select to authenticated using (public.is_admin());
create policy items_admin_read on public.invoice_items for select to authenticated using (public.is_admin());
create policy payments_admin_read on public.payments for select to authenticated using (public.is_admin());
create policy ledger_admin_read on public.ledger_entries for select to authenticated using (public.is_admin());
-- Espaço do cliente: só faturas aprovadas (emitidas/pagas) do próprio e-mail; nunca rascunhos nem anuladas.
create policy invoices_customer_read on public.invoices for select to authenticated
  using (status in ('issued', 'paid') and customer_email is not null and lower(customer_email) = public.auth_email());
create policy items_customer_read on public.invoice_items for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id and i.status in ('issued', 'paid') and i.customer_email is not null and lower(i.customer_email) = public.auth_email()));
create policy payments_customer_read on public.payments for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id and i.status in ('issued', 'paid') and i.customer_email is not null and lower(i.customer_email) = public.auth_email()));

-- ---------- cálculo (única fonte de verdade dos totais) ----------
create or replace function public._invoice_recalc(p_id uuid, p_registered boolean, p_gst integer, p_qst integer) returns void
language plpgsql as $$
declare sub integer; g integer := 0; q integer := 0;
begin
  select coalesce(sum(line_cents), 0) into sub from invoice_items where invoice_id = p_id;
  if sub < 0 then raise exception 'negative_total' using errcode = '22023'; end if;
  if p_registered then
    g := round(sub::numeric * p_gst / 100000)::integer;
    q := round(sub::numeric * p_qst / 100000)::integer;
  end if;
  update invoices set subtotal_cents = sub, gst_cents = g, qst_cents = q, total_cents = sub + g + q,
    tax_registered = p_registered, gst_rate_milli = case when p_registered then p_gst else 0 end, qst_rate_milli = case when p_registered then p_qst else 0 end
  where id = p_id;
end $$;

-- ---------- ações do painel (somente administradores) ----------
-- Cria/atualiza um RASCUNHO. p = { id?, customer_id?, customer_name, customer_email?, customer_address?, vehicle?, notes?, items:[{description, qty, unit_cents}] }
create or replace function public.admin_save_invoice(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; s invoice_settings; it jsonb; pos integer := 0; st text;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into s from invoice_settings;
  if jsonb_typeof(p -> 'items') is distinct from 'array' or jsonb_array_length(p -> 'items') = 0 then raise exception 'no_items' using errcode = '22023'; end if;
  if v_id is null then
    insert into invoices (customer_id, customer_name, customer_email, customer_address, vehicle, notes)
    values (nullif(p ->> 'customer_id', '')::uuid, trim(p ->> 'customer_name'), nullif(trim(lower(coalesce(p ->> 'customer_email', ''))), ''),
            coalesce(p ->> 'customer_address', ''), coalesce(p ->> 'vehicle', ''), coalesce(p ->> 'notes', ''))
    returning id into v_id;
  else
    select status into st from invoices where id = v_id for update;
    if st is null then raise exception 'not_found' using errcode = 'P0002'; end if;
    if st <> 'draft' then raise exception 'not_draft' using errcode = '22023'; end if;
    update invoices set customer_id = nullif(p ->> 'customer_id', '')::uuid, customer_name = trim(p ->> 'customer_name'),
      customer_email = nullif(trim(lower(coalesce(p ->> 'customer_email', ''))), ''), customer_address = coalesce(p ->> 'customer_address', ''),
      vehicle = coalesce(p ->> 'vehicle', ''), notes = coalesce(p ->> 'notes', '') where id = v_id;
    delete from invoice_items where invoice_id = v_id;
  end if;
  for it in select * from jsonb_array_elements(p -> 'items') loop
    pos := pos + 1;
    insert into invoice_items (invoice_id, position, description, qty, unit_cents, line_cents)
    values (v_id, pos, trim(it ->> 'description'), coalesce((it ->> 'qty')::integer, 1), (it ->> 'unit_cents')::integer,
            coalesce((it ->> 'qty')::integer, 1) * (it ->> 'unit_cents')::integer);
  end loop;
  perform public._invoice_recalc(v_id, s.tax_registered, s.gst_rate_milli, s.qst_rate_milli);
  return v_id;
end $$;

-- Aprovar e emitir: atribui o número sequencial, congela emissor e taxas. A partir daqui a fatura aparece no espaço do cliente.
create or replace function public.admin_issue_invoice(p_id uuid, p_on date default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare i invoices; s invoice_settings; v_on date := coalesce(p_on, (now() at time zone 'America/Toronto')::date); n integer; v_num text;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into i from invoices where id = p_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if i.status <> 'draft' then raise exception 'not_draft' using errcode = '22023'; end if;
  select * into s from invoice_settings;
  if btrim(s.legal_name) = '' then raise exception 'issuer_incomplete' using errcode = '22023'; end if;   -- configure o nome legal do emissor primeiro
  if s.tax_registered and (btrim(s.gst_number) = '' or btrim(s.qst_number) = '') then raise exception 'tax_numbers_missing' using errcode = '22023'; end if;
  perform public._invoice_recalc(p_id, s.tax_registered, s.gst_rate_milli, s.qst_rate_milli);
  insert into invoice_counters (year, last) values (extract(year from v_on)::integer, 1)
    on conflict (year) do update set last = invoice_counters.last + 1 returning last into n;
  v_num := extract(year from v_on)::integer || '-' || lpad(n::text, 4, '0');
  update invoices set number = v_num, status = case when total_cents = 0 then 'paid' else 'issued' end, issued_on = v_on, issued_at = now(),
    issuer = jsonb_build_object('legal_name', s.legal_name, 'trade_name', s.trade_name, 'address', s.address, 'phone', s.phone, 'email', s.email,
                                'neq', s.neq, 'gst_number', s.gst_number, 'qst_number', s.qst_number, 'footer_note', s.footer_note)
  where id = p_id;
  return jsonb_build_object('number', v_num);
end $$;

create or replace function public.admin_record_payment(p_id uuid, p_amount integer, p_method text, p_on date, p_note text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare i invoices; paid integer;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into i from invoices where id = p_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if i.status not in ('issued', 'paid') then raise exception 'not_payable' using errcode = '22023'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'bad_amount' using errcode = '22023'; end if;
  if i.paid_cents + p_amount > i.total_cents then raise exception 'overpayment' using errcode = '22023'; end if;
  insert into payments (invoice_id, amount_cents, method, paid_on, note) values (p_id, p_amount, p_method, p_on, left(coalesce(p_note, ''), 300));
  select coalesce(sum(amount_cents), 0) into paid from payments where invoice_id = p_id;
  update invoices set paid_cents = paid, status = case when paid >= total_cents then 'paid' else 'issued' end where id = p_id;
  return jsonb_build_object('paid_cents', paid, 'status', case when paid >= i.total_cents then 'paid' else 'issued' end);
end $$;

-- Fatura emitida nunca é apagada nem editada: só anulada (o número permanece), e apenas sem pagamentos.
create or replace function public.admin_void_invoice(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare i invoices;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into i from invoices where id = p_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if i.status = 'draft' then delete from invoices where id = p_id; return; end if;
  if i.status = 'void' then return; end if;
  if i.paid_cents > 0 then raise exception 'has_payments' using errcode = '22023'; end if;
  update invoices set status = 'void' where id = p_id;
end $$;

create or replace function public.admin_save_settings(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update invoice_settings set
    legal_name = left(coalesce(p ->> 'legal_name', ''), 120), trade_name = left(coalesce(nullif(p ->> 'trade_name', ''), 'Pneu Privilège'), 120),
    address = left(coalesce(p ->> 'address', ''), 300), phone = left(coalesce(p ->> 'phone', ''), 40), email = left(coalesce(p ->> 'email', ''), 254),
    neq = left(coalesce(p ->> 'neq', ''), 40), gst_number = left(coalesce(p ->> 'gst_number', ''), 40), qst_number = left(coalesce(p ->> 'qst_number', ''), 40),
    tax_registered = coalesce((p ->> 'tax_registered')::boolean, false),
    gst_rate_milli = coalesce((p ->> 'gst_rate_milli')::integer, 5000), qst_rate_milli = coalesce((p ->> 'qst_rate_milli')::integer, 9975),
    footer_note = left(coalesce(p ->> 'footer_note', ''), 200), updated_at = now()
  where id;
end $$;

create or replace function public.admin_add_ledger(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into ledger_entries (kind, occurred_on, category, description, amount_cents, gst_cents, qst_cents)
  values (p ->> 'kind', (p ->> 'occurred_on')::date, trim(p ->> 'category'), coalesce(p ->> 'description', ''), (p ->> 'amount_cents')::integer,
          coalesce((p ->> 'gst_cents')::integer, 0), coalesce((p ->> 'qst_cents')::integer, 0)) returning id into v_id;
  return v_id;
end $$;

create or replace function public.admin_delete_ledger(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from ledger_entries where id = p_id;
end $$;

revoke all on function public._invoice_recalc(uuid, boolean, integer, integer),
  public.admin_save_invoice(jsonb), public.admin_issue_invoice(uuid, date), public.admin_record_payment(uuid, integer, text, date, text),
  public.admin_void_invoice(uuid), public.admin_save_settings(jsonb), public.admin_add_ledger(jsonb), public.admin_delete_ledger(uuid)
  from public, anon, authenticated;
grant execute on function public.admin_save_invoice(jsonb), public.admin_issue_invoice(uuid, date), public.admin_record_payment(uuid, integer, text, date, text),
  public.admin_void_invoice(uuid), public.admin_save_settings(jsonb), public.admin_add_ledger(jsonb), public.admin_delete_ledger(uuid) to authenticated;
