-- Pneu Privilège — clientes, cupons únicos, indicação e consentimento (Loi 25 / LCAP).
-- Todas as tabelas têm RLS ativo e NENHUMA política para anon: o navegador nunca lê nem escreve direto.
-- O site público só fala com a Edge Function `promo` (service_role). O painel usa Supabase Auth + is_admin().

create extension if not exists pgcrypto with schema extensions;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (char_length(first_name) between 1 and 80),
  last_name text not null check (char_length(last_name) between 1 and 80),
  email text not null check (char_length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  email_key text not null unique,                 -- chave anti-duplicidade (minúsculas, sem +tag, sem pontos no gmail)
  phone text check (phone is null or char_length(phone) <= 30),
  phone_key text unique,                           -- só dígitos (10 últimos); nulo se não informado
  postal_code text not null check (postal_code ~ '^[A-Z][0-9][A-Z] [0-9][A-Z][0-9]$'),
  locale text not null default 'fr' check (locale in ('fr', 'en', 'pt', 'es')),
  -- consentimento comercial: facultativo, separado, com prova (data + versão do texto)
  marketing_consent boolean not null default false,
  consent_at timestamptz,
  consent_text_version text,
  privacy_version text not null,
  -- verificação de e-mail (só o hash do token fica no banco)
  verify_token_hash text unique,
  verify_expires_at timestamptz,
  email_verified_at timestamptz,
  unsubscribed_at timestamptz,
  referral_code text unique,                       -- código individual de indicação (criado na verificação)
  referred_by uuid references public.customers (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((marketing_consent and consent_at is not null and consent_text_version is not null) or not marketing_consent)
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references public.customers (id) on delete cascade,  -- 1 cupom por cliente
  code text not null unique,
  pct integer not null default 10 check (pct between 1 and 100),
  status text not null default 'issued' check (status in ('issued', 'redeemed', 'void')),
  issued_at timestamptz not null default now(),
  redeemed_at timestamptz,
  redeemed_note text,
  check ((status = 'redeemed') = (redeemed_at is not null))
);

create table public.service_history (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  performed_on date not null,
  description text not null check (char_length(description) between 1 and 300),
  total_cents integer check (total_cents is null or total_cents >= 0),
  created_at timestamptz not null default now()
);
create index service_history_customer_idx on public.service_history (customer_id, performed_on desc);

create table public.rate_limits (
  key text not null,
  action text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, action, window_start)
);

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text
);

alter table public.customers enable row level security;
alter table public.coupons enable row level security;
alter table public.service_history enable row level security;
alter table public.rate_limits enable row level security;
alter table public.admin_users enable row level security;

revoke all on all tables in schema public from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Leitura só para administradores autenticados (RLS); nenhuma escrita direta.
grant select on public.customers, public.coupons, public.service_history to authenticated;
create policy customers_admin_read on public.customers for select to authenticated using (public.is_admin());
create policy coupons_admin_read on public.coupons for select to authenticated using (public.is_admin());
create policy history_admin_read on public.service_history for select to authenticated using (public.is_admin());
-- (o token de verificação nunca é exposto: colunas sensíveis ficam fora do grant)
revoke select on public.customers from authenticated;
grant select (id, first_name, last_name, email, phone, postal_code, locale, marketing_consent, consent_at, consent_text_version,
              privacy_version, email_verified_at, unsubscribed_at, referral_code, referred_by, created_at)
  on public.customers to authenticated;

-- ---------- limitação de taxa (chave = hash do IP; janela fixa) ----------
create or replace function public.app_rate_limit(p_key text, p_action text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds); n integer;
begin
  insert into rate_limits (key, action, window_start) values (p_key, p_action, w)
  on conflict (key, action, window_start) do update set hits = rate_limits.hits + 1
  returning hits into n;
  delete from rate_limits where window_start < now() - interval '2 days';
  return n <= p_limit;
end $$;

-- ---------- cadastro ----------
-- Retorna: created | resent (existe e não verificado) | exists (já verificado; nada é revelado ao visitante).
create or replace function public.app_signup(
  p_first text, p_last text, p_email text, p_email_key text, p_phone text, p_phone_key text, p_postal text, p_locale text,
  p_marketing boolean, p_consent_version text, p_privacy_version text, p_referral_code text,
  p_token_hash text, p_ttl_hours integer default 48
) returns jsonb language plpgsql security definer set search_path = public as $$
declare c customers; ref_id uuid;
begin
  select * into c from customers where email_key = p_email_key or (p_phone_key is not null and phone_key = p_phone_key) limit 1;
  if found then
    if c.email_verified_at is not null then return jsonb_build_object('status', 'exists'); end if;
    update customers set verify_token_hash = p_token_hash, verify_expires_at = now() + make_interval(hours => p_ttl_hours)
      where id = c.id returning * into c;
    return jsonb_build_object('status', 'resent', 'email', c.email, 'first_name', c.first_name, 'locale', c.locale);
  end if;
  if p_referral_code is not null and p_referral_code <> '' then
    select id into ref_id from customers where referral_code = upper(p_referral_code) and email_verified_at is not null;
  end if;
  insert into customers (first_name, last_name, email, email_key, phone, phone_key, postal_code, locale, marketing_consent, consent_at,
                         consent_text_version, privacy_version, verify_token_hash, verify_expires_at, referred_by)
  values (p_first, p_last, p_email, p_email_key, p_phone, p_phone_key, p_postal, p_locale, coalesce(p_marketing, false),
          case when p_marketing then now() end, case when p_marketing then p_consent_version end, p_privacy_version,
          p_token_hash, now() + make_interval(hours => p_ttl_hours), ref_id)
  returning * into c;
  return jsonb_build_object('status', 'created', 'email', c.email, 'first_name', c.first_name, 'locale', c.locale);
end $$;

-- ---------- verificação de e-mail + emissão do cupom exclusivo ----------
create or replace function public.app_verify(p_token_hash text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c customers; k coupons; tries integer := 0; first_time boolean := false;
begin
  select * into c from customers where verify_token_hash = p_token_hash for update;
  if not found then return jsonb_build_object('status', 'invalid'); end if;
  if c.email_verified_at is null and c.verify_expires_at < now() then return jsonb_build_object('status', 'expired'); end if;
  if c.email_verified_at is null then
    first_time := true;
    update customers set email_verified_at = now(), referral_code = 'RF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
      where id = c.id returning * into c;
  end if;
  select * into k from coupons where customer_id = c.id;
  if not found then
    loop
      begin
        insert into coupons (customer_id, code) values (c.id, 'PP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)))
          returning * into k;
        exit;
      exception when unique_violation then
        tries := tries + 1; if tries > 5 then raise; end if;
      end;
    end loop;
  end if;
  return jsonb_build_object('status', 'ok', 'first_time', first_time, 'customer_id', c.id, 'code', k.code, 'pct', k.pct, 'coupon_status', k.status, 'referral_code', c.referral_code,
                            'email', c.email, 'first_name', c.first_name, 'locale', c.locale);
end $$;

-- ---------- validação (usada pelo calculador; nunca decidida só no navegador) ----------
-- PP-… : cupom de boas-vindas, uso único (status issued). RF-… : crédito de indicação = 5 % por cliente indicado
-- que concluiu um serviço nos últimos 365 dias (cumulativo).
create or replace function public.app_validate_coupon(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_code)); k coupons; c customers; n integer;
begin
  if v_code like 'PP-%' then
    select k2.* into k from coupons k2 join customers cu on cu.id = k2.customer_id
      where k2.code = v_code and cu.email_verified_at is not null;
    if not found or k.status <> 'issued' then return jsonb_build_object('valid', false); end if;
    return jsonb_build_object('valid', true, 'kind', 'welcome', 'pct', k.pct, 'code', k.code);
  elsif v_code like 'RF-%' then
    select * into c from customers where referral_code = v_code and email_verified_at is not null;
    if not found then return jsonb_build_object('valid', false); end if;
    select count(*) into n from customers r where r.referred_by = c.id and r.email_verified_at is not null
      and exists (select 1 from service_history s where s.customer_id = r.id and s.performed_on >= current_date - 365);
    if n = 0 then return jsonb_build_object('valid', false, 'reason', 'no_credit'); end if;
    return jsonb_build_object('valid', true, 'kind', 'referral', 'pct', least(100, 5 * n), 'code', c.referral_code);
  end if;
  return jsonb_build_object('valid', false);
end $$;

-- ---------- cancelamento de inscrição comercial (LCAP: simples e imediato) ----------
create or replace function public.app_unsubscribe(p_customer uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c customers;
begin
  update customers set marketing_consent = false, unsubscribed_at = coalesce(unsubscribed_at, now())
    where id = p_customer returning * into c;
  if not found then return jsonb_build_object('status', 'invalid'); end if;
  return jsonb_build_object('status', 'ok', 'locale', c.locale);
end $$;

-- ---------- ações do painel (somente administradores) ----------
create or replace function public.admin_redeem_coupon(p_code text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k coupons;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update coupons set status = 'redeemed', redeemed_at = now(), redeemed_note = left(p_note, 300)
    where code = upper(trim(p_code)) and status = 'issued' returning * into k;
  if not found then return jsonb_build_object('status', 'not_available'); end if;
  return jsonb_build_object('status', 'ok', 'code', k.code);
end $$;

create or replace function public.admin_add_service(p_customer uuid, p_on date, p_desc text, p_total_cents integer default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare id uuid;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into service_history (customer_id, performed_on, description, total_cents) values (p_customer, p_on, p_desc, p_total_cents) returning service_history.id into id;
  return id;
end $$;

-- Direito ao apagamento (Loi 25): remove cliente, cupom e histórico.
create or replace function public.admin_delete_customer(p_customer uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from customers where id = p_customer;
end $$;

-- Execução: funções app_* só para service_role (Edge Function); admin_* só para authenticated.
revoke all on function public.app_rate_limit(text, text, integer, integer), public.app_signup(text, text, text, text, text, text, text, text, boolean, text, text, text, text, integer),
  public.app_verify(text), public.app_validate_coupon(text), public.app_unsubscribe(uuid),
  public.admin_redeem_coupon(text, text), public.admin_add_service(uuid, date, text, integer), public.admin_delete_customer(uuid)
  from public, anon, authenticated;
grant execute on function public.app_rate_limit(text, text, integer, integer), public.app_signup(text, text, text, text, text, text, text, text, boolean, text, text, text, text, integer),
  public.app_verify(text), public.app_validate_coupon(text), public.app_unsubscribe(uuid) to service_role;
grant execute on function public.admin_redeem_coupon(text, text), public.admin_add_service(uuid, date, text, integer), public.admin_delete_customer(uuid) to authenticated;
