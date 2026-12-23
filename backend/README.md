# Backend de clientes e cupons (Supabase gratuito + Resend gratuito)

Nada aqui está ativo até você criar as contas e definir as variáveis. Sem `PROMO_API_URL`, o site **não mostra o modal nem coleta dados**.

## O que existe
- `supabase/migrations/…_customers_promo.sql`: tabelas `customers`, `coupons`, `service_history`, `rate_limits`, `admin_users`, RLS sem política para visitantes, funções `app_*` (só `service_role`) e `admin_*` (só administradores).
- `supabase/functions/promo`: Edge Function pública (`signup`, `verify`, `validate`, `unsubscribe`). Cupons são criados e validados **aqui e no banco**, nunca só no navegador.
- Painel: `/admin/` do site (login Supabase Auth, leitura protegida por RLS, exportação CSV/Excel).
- Testes: `npm run test:db` (PostgreSQL local, ver `backend/test/reset.sh`) e testes unitários em `tests/unit/promo-*.test.ts`.

## Regras garantidas pelo banco
Um cupom por cliente (`unique`), código aleatório `PP-XXXXXXXXXX` emitido só após verificar o e-mail, uso único (`admin_redeem_coupon` é atômico), duplicidade por e-mail (sem `+tag`, sem pontos no Gmail) e telefone, consentimento comercial separado com prova (data + versão), indicação `RF-XXXXXXXX` (5 % por indicado verificado que concluiu um serviço, 365 dias).

## Ativar (uma vez)
1. **Supabase** (plano Free): criar projeto (região Canadá). `supabase link --project-ref …` e `supabase db push`.
2. Authentication → desativar *sign ups* e *anonymous sign-ins*. Criar o administrador (Authentication → Users) e inserir em `admin_users` (SQL no `docs/SUPABASE.md` do sistema privado).
3. **Resend** (plano Free): verificar o domínio do remetente.
4. Segredos da função: `supabase secrets set RESEND_API_KEY=… MAIL_FROM="Pneu Privilège <no-reply@SEU-DOMINIO>" SITE_URL=https://luizfsak-cmd.github.io/pneu-privilege-site ALLOWED_ORIGIN=https://luizfsak-cmd.github.io IP_SALT=$(openssl rand -hex 24) UNSUB_SECRET=$(openssl rand -hex 32) BUSINESS_NAME="…" BUSINESS_ADDRESS="…" BUSINESS_EMAIL=…`
5. `supabase functions deploy promo --no-verify-jwt`
6. GitHub → Settings → Secrets and variables → Actions → **Variables**: `PROMO_API_URL=https://<ref>.supabase.co/functions/v1/promo`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` (a chave anon é pública por desenho; a segurança vem do RLS). Reexecutar o workflow *Deploy Pages*.

## Loi 25 / LCAP: pendente do proprietário
Endereço postal do remetente (obrigatório nos e-mails), revisão jurídica da política de confidentialité, nome legal da empresa, e definição da duração de conservação. Os e-mails de verificação e de cupom são transacionais; mensagens promocionais futuras só podem ir a quem marcou o consentimento e devem trazer o link de desinscrição.

## Facturation (migration `20261223000001_invoicing.sql`)

- Appliquer après `20261222000001`. Tables: `invoice_settings`, `invoice_counters`, `invoices`, `invoice_items`, `payments`, `ledger_entries`; RLS partout; aucune lecture anonyme. Les administrateurs (`admin_users`) lisent tout via les RPC/tables; un client authentifié ne lit que ses factures `issued`/`paid` dont le courriel vérifié (JWT) correspond.
- Numérotation `AAAA-NNNN` séquentielle par année, attribuée à l'émission (`admin_issue_invoice`); l'émetteur, les taux et les totaux sont figés. Les brouillons n'ont pas de numéro; une facture annulée garde le sien.
- Courriel: `supabase functions deploy invoice-email` (JWT requis, vérifie `admin_users`; secrets comme `promo`: `RESEND_API_KEY`, `MAIL_FROM`, `SITE_URL`, `ALLOWED_ORIGIN`, `BUSINESS_*`).
- Tests: `PP_TEST_DB=1 npx vitest run backend` (base PostgreSQL jetable, `backend/test/reset.sh`).
