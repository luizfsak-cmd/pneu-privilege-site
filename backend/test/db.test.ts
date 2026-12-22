// Testes de integração do banco (PostgreSQL). Rodam só com PP_TEST_DB=1 e o banco criado por backend/test/reset.sh.
import { Client } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const run = process.env.PP_TEST_DB === '1';
const d = run ? describe : describe.skip;

let db: Client;
const q = (sql: string, p: unknown[] = []) => db.query(sql, p);
const signup = async (o: Partial<Record<string, unknown>> = {}) => {
  const a = { first: 'Marie', last: 'Tremblay', email: 'marie@example.com', ekey: 'marie@example.com', phone: null, pkey: null, postal: 'H1A 1A1', locale: 'fr', mk: false, ref: null, tok: 'tok-' + Math.random(), ...o };
  const r = await q('select app_signup($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) r',
    [a.first, a.last, a.email, a.ekey, a.phone, a.pkey, a.postal, a.locale, a.mk, 'c-v1', 'p-v1', a.ref, a.tok]);
  return { res: r.rows[0].r, tok: a.tok as string };
};
const verify = async (tok: string) => (await q('select app_verify($1) r', [tok])).rows[0].r;
const as = async (role: string, sub = '') => { await q(`set role ${role}`); await q(`select set_config('request.jwt.sub', $1, false)`, [sub]); };
const reset = async () => { await q('reset role'); await q(`select set_config('request.jwt.sub','',false)`); };

d('banco de clientes e cupons', () => {
  beforeAll(async () => { db = new Client({ database: 'pp_test' }); await db.connect(); });
  afterAll(async () => { await db.end(); });
  beforeEach(async () => { await reset(); await q('truncate customers, rate_limits, admin_users restart identity cascade'); await q('truncate auth.users cascade'); });

  it('cadastro cria cliente não verificado, sem cupom antes da verificação', async () => {
    const { res } = await signup();
    expect(res.status).toBe('created');
    expect((await q('select count(*)::int n from coupons')).rows[0].n).toBe(0);
  });

  it('verificação emite cupom exclusivo PP-…, 10 %, e é idempotente (first_time só na primeira)', async () => {
    const a = await signup(); const b = await signup({ email: 'joao@example.com', ekey: 'joao@example.com' });
    const v1 = await verify(a.tok); const v1b = await verify(a.tok); const v2 = await verify(b.tok);
    expect(v1.status).toBe('ok'); expect(v1.code).toMatch(/^PP-[0-9A-F]{10}$/); expect(v1.pct).toBe(10);
    expect(v1.first_time).toBe(true); expect(v1b.first_time).toBe(false); expect(v1b.code).toBe(v1.code);
    expect(v2.code).not.toBe(v1.code);
    expect(v1.referral_code).toMatch(/^RF-[0-9A-F]{8}$/);
    expect((await q('select count(*)::int n from coupons')).rows[0].n).toBe(2);
  });

  it('token inválido ou expirado não emite cupom', async () => {
    expect((await verify('nao-existe')).status).toBe('invalid');
    const a = await signup();
    await q(`update customers set verify_expires_at = now() - interval '1 minute'`);
    expect((await verify(a.tok)).status).toBe('expired');
    expect((await q('select count(*)::int n from coupons')).rows[0].n).toBe(0);
  });

  it('impede duplicidade por e-mail (chave) e por telefone; reenvia se não verificado; esconde se já verificado', async () => {
    const a = await signup({ phone: '514 555 0123', pkey: '5145550123' });
    const again = await signup({ email: 'Marie+x@example.com' });   // mesma ekey
    expect(again.res.status).toBe('resent');
    const samePhone = await signup({ email: 'outro@example.com', ekey: 'outro@example.com', phone: '(514) 555-0123', pkey: '5145550123' });
    expect(samePhone.res.status).toBe('resent');
    expect((await q('select count(*)::int n from customers')).rows[0].n).toBe(1);
    const newTok = (await q('select verify_token_hash h from customers')).rows[0].h;
    expect(newTok).toBe(samePhone.tok);
    await verify(samePhone.tok);
    expect((await signup()).res.status).toBe('exists');
    expect(a.res.status).toBe('created');
    expect((await q('select count(*)::int n from coupons')).rows[0].n).toBe(1);
  });

  it('cupom de boas-vindas: validação, uso único e bloqueio após resgate', async () => {
    const a = await signup(); const v = await verify(a.tok);
    const ok = (await q('select app_validate_coupon($1) r', [v.code.toLowerCase()])).rows[0].r;
    expect(ok).toMatchObject({ valid: true, kind: 'welcome', pct: 10 });
    expect((await q('select app_validate_coupon($1) r', ['PP-0000000000'])).rows[0].r.valid).toBe(false);
    const u = (await q(`insert into auth.users (email) values ('admin@x.ca') returning id`)).rows[0].id;
    await q('insert into admin_users (user_id) values ($1)', [u]);
    await as('authenticated', u);
    expect((await q('select admin_redeem_coupon($1) r', [v.code])).rows[0].r.status).toBe('ok');
    expect((await q('select admin_redeem_coupon($1) r', [v.code])).rows[0].r.status).toBe('not_available');
    await reset();
    expect((await q('select app_validate_coupon($1) r', [v.code])).rows[0].r.valid).toBe(false);
  });

  it('crédito de indicação: 5 % por indicado que concluiu serviço (cumulativo, 365 dias)', async () => {
    const r = await signup({ email: 'ref@example.com', ekey: 'ref@example.com' }); const rv = await verify(r.tok);
    expect((await q('select app_validate_coupon($1) r', [rv.referral_code])).rows[0].r).toMatchObject({ valid: false, reason: 'no_credit' });
    const f1 = await signup({ email: 'f1@example.com', ekey: 'f1@example.com', ref: rv.referral_code }); await verify(f1.tok);
    const f2 = await signup({ email: 'f2@example.com', ekey: 'f2@example.com', ref: rv.referral_code }); await verify(f2.tok);
    expect((await q('select count(*)::int n from customers where referred_by is not null')).rows[0].n).toBe(2);
    const u = (await q(`insert into auth.users (email) values ('admin@x.ca') returning id`)).rows[0].id;
    await q('insert into admin_users (user_id) values ($1)', [u]); await as('authenticated', u);
    const ids = (await q(`select id, email from customers where email like 'f%'`)).rows;
    await q(`select admin_add_service($1, current_date, 'Changement 4 pneus', 8500)`, [ids[0].id]);
    await reset();
    expect((await q('select app_validate_coupon($1) r', [rv.referral_code])).rows[0].r).toMatchObject({ valid: true, kind: 'referral', pct: 5 });
    await as('authenticated', u);
    await q(`select admin_add_service($1, current_date, 'Montage', 11000)`, [ids[1].id]);
    await q(`select admin_add_service($1, current_date - 400, 'Ancien', 1000)`, [ids[1].id]);
    await reset();
    expect((await q('select app_validate_coupon($1) r', [rv.referral_code])).rows[0].r.pct).toBe(10);
    // código de indicação inexistente / indicador não verificado
    const fake = await signup({ email: 'x@example.com', ekey: 'x@example.com', ref: 'RF-FFFFFFFF' });
    expect(fake.res.status).toBe('created');
    expect((await q(`select referred_by from customers where email_key='x@example.com'`)).rows[0].referred_by).toBeNull();
  });

  it('consentimento comercial é facultativo, com prova (data + versão) e cancelamento', async () => {
    await signup({ mk: true, email: 'a@example.com', ekey: 'a@example.com' });
    await signup({ mk: false, email: 'b@example.com', ekey: 'b@example.com' });
    const rows = (await q(`select email, marketing_consent m, consent_at is not null has_at, consent_text_version v from customers order by email`)).rows;
    expect(rows).toEqual([{ email: 'a@example.com', m: true, has_at: true, v: 'c-v1' }, { email: 'b@example.com', m: false, has_at: false, v: null }]);
    const id = (await q(`select id from customers where email='a@example.com'`)).rows[0].id;
    expect((await q('select app_unsubscribe($1) r', [id])).rows[0].r.status).toBe('ok');
    expect((await q(`select marketing_consent m, unsubscribed_at is not null u from customers where id=$1`, [id])).rows[0]).toEqual({ m: false, u: true });
    const bid = (await q(`select id from customers where email='b@example.com'`)).rows[0].id;
    await expect(q(`update customers set marketing_consent = true where id = $1`, [bid])).rejects.toThrow();   // sem prova de consentimento
  });

  it('validações do banco: código postal e e-mail inválidos são recusados', async () => {
    await expect(signup({ postal: 'XXXXXX' })).rejects.toThrow();
    await expect(signup({ email: 'sem-arroba', ekey: 'sem-arroba' })).rejects.toThrow();
  });

  it('limite de taxa', async () => {
    const r = [];
    for (let i = 0; i < 4; i++) r.push((await q(`select app_rate_limit('k','signup',3,3600) ok`)).rows[0].ok);
    expect(r).toEqual([true, true, true, false]);
  });

  it('segurança: anon e usuário comum não leem nada nem executam funções internas', async () => {
    const a = await signup(); await verify(a.tok);
    await as('anon');
    await expect(q('select * from customers')).rejects.toThrow(/permission denied/);
    await expect(q('select * from coupons')).rejects.toThrow(/permission denied/);
    await expect(q(`select app_validate_coupon('PP-1')`)).rejects.toThrow(/permission denied/);
    await expect(q(`select admin_redeem_coupon('PP-1')`)).rejects.toThrow(/permission denied/);
    await reset();
    const u = (await q(`insert into auth.users (email) values ('user@x.ca') returning id`)).rows[0].id;
    await as('authenticated', u);
    expect((await q('select id, email from customers')).rows).toHaveLength(0);      // RLS: não é admin
    await expect(q(`select admin_redeem_coupon('PP-1')`)).rejects.toThrow(/forbidden/);
    await expect(q(`select verify_token_hash from customers`)).rejects.toThrow(/permission denied/);   // coluna sensível
    await expect(q(`insert into customers (first_name) values ('x')`)).rejects.toThrow();
    await reset();
    await as('service_role');
    expect((await q(`select app_validate_coupon('PP-1') r`)).rows[0].r.valid).toBe(false);
  });

  it('administrador lê clientes (sem token) com cupom e histórico, e apaga (Loi 25)', async () => {
    const a = await signup({ mk: true }); const v = await verify(a.tok);
    const u = (await q(`insert into auth.users (email) values ('admin@x.ca') returning id`)).rows[0].id;
    await q('insert into admin_users (user_id) values ($1)', [u]); await as('authenticated', u);
    const cid = (await q('select id from customers')).rows[0].id;
    await q(`select admin_add_service($1, current_date, 'Changement 4 pneus', 8500)`, [cid]);
    const rows = (await q(`select c.email, c.postal_code, c.marketing_consent, k.code, k.status, (select count(*)::int from service_history s where s.customer_id=c.id) n from customers c join coupons k on k.customer_id=c.id`)).rows;
    expect(rows[0]).toMatchObject({ email: 'marie@example.com', postal_code: 'H1A 1A1', marketing_consent: true, code: v.code, status: 'issued', n: 1 });
    await q('select admin_delete_customer($1)', [cid]);
    expect((await q('select count(*)::int n from customers')).rows[0].n).toBe(0);
    expect((await q('select count(*)::int n from coupons')).rows[0].n).toBe(0);
    expect((await q('select count(*)::int n from service_history')).rows[0].n).toBe(0);
  });
});
