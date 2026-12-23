// Testes de integração: faturas, impostos, numeração, pagamentos, RLS do espaço do cliente. Só com PP_TEST_DB=1.
import { Client } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const run = process.env.PP_TEST_DB === '1';
const d = run ? describe : describe.skip;
let db: Client;
const q = (sql: string, p: unknown[] = []) => db.query(sql, p);
const as = async (role: string, sub = '', email = '') => {
  await q(`set role ${role}`);
  await q(`select set_config('request.jwt.sub', $1, false)`, [sub]);
  await q(`select set_config('request.jwt.claims', $1, false)`, [email ? JSON.stringify({ email }) : '']);
};
const reset = async () => { await q('reset role'); await q(`select set_config('request.jwt.sub','',false)`); await q(`select set_config('request.jwt.claims','',false)`); };
const asAdmin = () => as('authenticated', ADMIN, 'admin@example.com');
const superSql = async (sql: string) => { await reset(); await q(sql); await asAdmin(); };
const ADMIN = '11111111-1111-1111-1111-111111111111';
const OTHER = '22222222-2222-2222-2222-222222222222';
const items = [{ description: 'Changement de 4 roues', qty: 1, unit_cents: 8000 }, { description: 'Déplacement', qty: 1, unit_cents: 1500 }];
const draft = async (o: Record<string, unknown> = {}) => (await q('select admin_save_invoice($1::jsonb) id', [JSON.stringify({ customer_name: 'Jean Tremblay', customer_email: 'jean@example.com', vehicle: 'Civic 2018', items, ...o })])).rows[0].id as string;

d('faturas', () => {
  beforeAll(async () => { db = new Client({ database: 'pp_test' }); await db.connect(); });
  afterAll(async () => { await db.end(); });
  beforeEach(async () => {
    await reset();
    await q('truncate payments, invoice_items, invoices, invoice_counters, ledger_entries, admin_users restart identity cascade');
    await q('truncate auth.users cascade');
    await q('insert into auth.users (id, email) values ($1, $2), ($3, $4)', [ADMIN, 'admin@example.com', OTHER, 'outra@example.com']);
    await q('insert into admin_users (user_id) values ($1)', [ADMIN]);
    await q(`update invoice_settings set tax_registered = false, gst_rate_milli = 5000, qst_rate_milli = 9975, legal_name = 'Fournisseur Test'`);
    await as('authenticated', ADMIN, 'admin@example.com');
  });

  it('não inscrito: impostos zero, total = subtotal (exemplo 80 + 15 = 95,00 $)', async () => {
    const id = await draft();
    const r = (await q('select * from invoices where id = $1', [id])).rows[0];
    expect([r.subtotal_cents, r.gst_cents, r.qst_cents, r.total_cents, r.tax_registered]).toEqual([9500, 0, 0, 9500, false]);
    expect(r.status).toBe('draft'); expect(r.number).toBeNull();
  });

  it('inscrito: TPS 5 % e TVQ 9,975 % sobre o subtotal, arredondados ao centavo', async () => {
    await superSql(`update invoice_settings set tax_registered = true`);
    const id = await draft();
    const r = (await q('select * from invoices where id = $1', [id])).rows[0];
    expect([r.subtotal_cents, r.gst_cents, r.qst_cents, r.total_cents]).toEqual([9500, 475, 948, 10923]);   // 9500×5 % = 475,00; 9500×9,975 % = 947,625 → 948
    const id2 = await draft({ items: [{ description: 'x', qty: 3, unit_cents: 1099 }] });
    const r2 = (await q('select * from invoices where id = $1', [id2])).rows[0];
    expect([r2.subtotal_cents, r2.gst_cents, r2.qst_cents, r2.total_cents]).toEqual([3297, 165, 329, 3791]);   // 164,85→165 ; 328,8→329
  });

  it('desconto (linha negativa) reduz a base dos impostos; total negativo é recusado', async () => {
    await superSql(`update invoice_settings set tax_registered = true`);
    const id = await draft({ items: [{ description: 'Service', qty: 1, unit_cents: 10000 }, { description: 'Rabais 10 %', qty: 1, unit_cents: -1000 }] });
    expect((await q('select subtotal_cents s, total_cents t from invoices where id = $1', [id])).rows[0]).toEqual({ s: 9000, t: 10348 });
    await expect(draft({ items: [{ description: 'x', qty: 1, unit_cents: -100 }] })).rejects.toThrow(/negative_total/);
  });

  it('emitir exige nome legal do emissor e, se inscrito, números de TPS/TVQ', async () => {
    const id = await draft();
    await superSql(`update invoice_settings set legal_name = ''`);
    await expect(q('select admin_issue_invoice($1)', [id])).rejects.toThrow(/issuer_incomplete/);
    await superSql(`update invoice_settings set legal_name = 'X', tax_registered = true`);
    await expect(q('select admin_issue_invoice($1)', [id])).rejects.toThrow(/tax_numbers_missing/);
    await superSql(`update invoice_settings set gst_number = '1 RT0001', qst_number = '2 TQ0001'`);
    await expect(q('select admin_issue_invoice($1)', [id])).resolves.toBeTruthy();
  });

  it('emitir: número sequencial por ano, congela emissor e taxas, muda estado; rascunho deixa de ser editável', async () => {
    const a = await draft(); const b = await draft();
    const n1 = (await q('select admin_issue_invoice($1, $2) r', [a, '2027-04-15'])).rows[0].r.number;
    const n2 = (await q('select admin_issue_invoice($1, $2) r', [b, '2027-04-16'])).rows[0].r.number;
    expect([n1, n2]).toEqual(['2027-0001', '2027-0002']);
    const c = await draft();
    expect((await q('select admin_issue_invoice($1, $2) r', [c, '2028-01-02'])).rows[0].r.number).toBe('2028-0001');
    const r = (await q('select status, issuer, issued_on::text from invoices where id = $1', [a])).rows[0];
    expect(r.status).toBe('issued'); expect(r.issuer.legal_name).toBe('Fournisseur Test'); expect(r.issued_on).toBe('2027-04-15');
    await superSql(`update invoice_settings set legal_name = 'Autre nom'`);
    expect((await q('select issuer from invoices where id = $1', [a])).rows[0].issuer.legal_name).toBe('Fournisseur Test');
    await expect(q('select admin_issue_invoice($1)', [a])).rejects.toThrow(/not_draft/);
    await expect(draft({ id: a })).rejects.toThrow(/not_draft/);
  });

  it('pagamentos: parcial → issued, total → paid; excedente e valor inválido recusados; só emitidas', async () => {
    const id = await draft();
    await expect(q(`select admin_record_payment($1, 100, 'cash', '2027-04-15')`, [id])).rejects.toThrow(/not_payable/);
    await q('select admin_issue_invoice($1, $2)', [id, '2027-04-15']);
    expect((await q(`select admin_record_payment($1, 4000, 'cash', '2027-04-15') r`, [id])).rows[0].r).toEqual({ paid_cents: 4000, status: 'issued' });
    await expect(q(`select admin_record_payment($1, 5501, 'cash', '2027-04-15')`, [id])).rejects.toThrow(/overpayment/);
    await expect(q(`select admin_record_payment($1, 0, 'cash', '2027-04-15')`, [id])).rejects.toThrow(/bad_amount/);
    await expect(q(`select admin_record_payment($1, 100, 'bitcoin', '2027-04-15')`, [id])).rejects.toThrow();
    expect((await q(`select admin_record_payment($1, 5500, 'etransfer', '2027-04-20') r`, [id])).rows[0].r).toEqual({ paid_cents: 9500, status: 'paid' });
    expect((await q('select status, paid_cents from invoices where id = $1', [id])).rows[0]).toEqual({ status: 'paid', paid_cents: 9500 });
  });

  it('anular: só sem pagamentos, número permanece; rascunho é apagado', async () => {
    const a = await draft(); const b = await draft();
    await q('select admin_issue_invoice($1, $2)', [a, '2027-04-15']);
    await q('select admin_issue_invoice($1, $2)', [b, '2027-04-15']);
    await q(`select admin_record_payment($1, 100, 'cash', '2027-04-15')`, [b]);
    await expect(q('select admin_void_invoice($1)', [b])).rejects.toThrow(/has_payments/);
    await q('select admin_void_invoice($1)', [a]);
    expect((await q('select status, number from invoices where id = $1', [a])).rows[0]).toEqual({ status: 'void', number: '2027-0001' });
    const c = await draft(); await q('select admin_void_invoice($1)', [c]);
    expect((await q('select count(*)::int n from invoices where id = $1', [c])).rows[0].n).toBe(0);
  });

  it('espaço do cliente: só vê faturas aprovadas do próprio e-mail; nada de rascunho, anuladas ou de outros', async () => {
    const a = await draft(); const b = await draft(); const c = await draft({ customer_email: 'outro@example.com' }); const dr = await draft();
    for (const id of [a, b, c]) await q('select admin_issue_invoice($1, $2)', [id, '2027-04-15']);
    await q('select admin_void_invoice($1)', [b]);
    await q(`select admin_record_payment($1, 500, 'cash', '2027-04-16')`, [a]);
    await reset(); await as('authenticated', OTHER, 'Jean@Example.com');
    const mine = (await q('select id, number from invoices order by number')).rows;
    expect(mine.map((r) => r.id)).toEqual([a]);
    expect(dr).toBeTruthy();
    expect((await q('select count(*)::int n from invoice_items')).rows[0].n).toBe(2);
    expect((await q('select count(*)::int n from payments')).rows[0].n).toBe(1);
    await expect(q('select * from invoice_settings')).resolves.toMatchObject({ rowCount: 0 });
    await expect(q('select * from ledger_entries')).resolves.toMatchObject({ rowCount: 0 });
    await expect(q(`update invoices set total_cents = 1`)).rejects.toThrow(/permission denied/);
    await expect(q(`select admin_issue_invoice($1)`, [a])).rejects.toThrow(/forbidden|not_draft/);
  });

  it('anon e usuário comum não acessam nada; funções admin_* recusam não administradores', async () => {
    const a = await draft(); await q('select admin_issue_invoice($1)', [a]);
    await reset(); await as('anon');
    await expect(q('select * from invoices')).rejects.toThrow(/permission denied/);
    await reset(); await as('authenticated', OTHER, 'sem-fatura@example.com');
    expect((await q('select * from invoices')).rowCount).toBe(0);
    await expect(q(`select admin_save_invoice('{"customer_name":"x","items":[{"description":"a","qty":1,"unit_cents":1}]}'::jsonb)`)).rejects.toThrow(/forbidden/);
    await expect(q(`select admin_save_settings('{}'::jsonb)`)).rejects.toThrow(/forbidden/);
    await expect(q(`select admin_add_ledger('{}'::jsonb)`)).rejects.toThrow(/forbidden/);
  });

  it('receitas e despesas: inserir, validar e apagar; configurações salvas', async () => {
    await q(`select admin_add_ledger('{"kind":"expense","occurred_on":"2027-04-10","category":"Essence","description":"Plein","amount_cents":6000,"gst_cents":261,"qst_cents":521}'::jsonb)`);
    const id = (await q(`select admin_add_ledger('{"kind":"income","occurred_on":"2027-04-11","category":"Vente pneus","amount_cents":10000}'::jsonb) id`)).rows[0].id;
    expect((await q('select count(*)::int n from ledger_entries')).rows[0].n).toBe(2);
    await expect(q(`select admin_add_ledger('{"kind":"gift","occurred_on":"2027-04-11","category":"x","amount_cents":1}'::jsonb)`)).rejects.toThrow();
    await expect(q(`select admin_add_ledger('{"kind":"expense","occurred_on":"2027-04-11","category":"x","amount_cents":0}'::jsonb)`)).rejects.toThrow();
    await q('select admin_delete_ledger($1)', [id]);
    expect((await q('select count(*)::int n from ledger_entries')).rows[0].n).toBe(1);
    await q(`select admin_save_settings('{"legal_name":"Maria Silva","tax_registered":true,"gst_number":"123456789 RT0001"}'::jsonb)`);
    expect((await q('select legal_name, tax_registered, gst_rate_milli from invoice_settings')).rows[0]).toEqual({ legal_name: 'Maria Silva', tax_registered: true, gst_rate_milli: 5000 });
  });
});
