import { describe, expect, it } from 'vitest';
import { commercial, getFaq, getPricing, getTips, getUi, uiKeys, calculatorStrings, getDiscounts, getCarousel, getServices } from '@/lib/content';
import { calculate, newVehicle, money, activeDef, resolveCoupon, isClosedDay, zoneState, normalize } from '@/lib/calculator';
import { switchLocalePath, localizedPath } from '@/lib/i18n/paths';

describe('conteúdo FR/EN', () => {
  it('FAQ tem 27 perguntas em 4 grupos, com estrutura equivalente', () => {
    const g = getFaq().groups;
    expect(g.map((x) => x.items.length)).toEqual([5, 9, 5, 8]);
    g.forEach((x) => x.items.forEach((i) => { expect(i.q.fr).toBeTruthy(); expect(i.q.en).toBeTruthy(); expect(i.a.fr).toBeTruthy(); expect(i.a.en).toBeTruthy(); }));
  });
  it('todas as chaves de UI existem em FR e EN', () => {
    for (const l of ['fr', 'en'] as const) { const ui = getUi(l); uiKeys().forEach((k) => expect(ui(k).length).toBeGreaterThan(0)); }
  });
  it('chave de UI ausente lança erro', () => expect(() => getUi('fr')('nao.existe')).toThrow());
  it('textos da calculadora têm as mesmas chaves', () => expect(Object.keys(calculatorStrings.fr).sort()).toEqual(Object.keys(calculatorStrings.en).sort()));
  it('tabela de preços coincide com as regras comerciais (centavos)', () => {
    const rows = getPricing().groups.flatMap((g) => g.rows);
    const cents = (i: number, k: number) => { const r = rows[i]!; return r.kind === 'byCategory' ? (r.values[k] as { cents: number }).cents : (r.value as { cents: number }).cents; };
    const P = commercial.prices; const c = ['car', 'suv', 'truck'] as const;
    c.forEach((cat, k) => { expect(cents(0, k)).toBe(P.swap[cat]); expect(cents(1, k)).toBe(P.bal[cat]); expect(cents(2, k)).toBe(P.rf); expect(cents(3, k)).toBe(P.mount[cat]); });
    expect([cents(4, 0), cents(5, 0), cents(6, 0), cents(7, 0), cents(8, 0)]).toEqual([P.plug, P.valve, P.tp.install, P.tp.program, P.tp.both]);
  });
  it('rabais ordenados do maior para o menor', () => {
    const n = getDiscounts().items.map((d) => parseInt(d.badge.replace(/[^\d]/g, ''), 10));
    expect(n.slice(0, 5)).toEqual([15, 10, 10, 10, 5]);
  });
  it('carrossel referencia itens existentes; dicas de inverno presentes', () => {
    getCarousel().items.forEach((i) => { if (i.kind !== 'extra') expect(i.kind === 'service' ? getServices().items[i.ref] : getDiscounts().items[i.ref]).toBeTruthy(); });
    expect(getTips().tips.length).toBe(5);
  });
});

describe('regras de negócio', () => {
  it('exemplos da tabela de deslocamento (legado): 3/8/15/30 km', () => {
    const tot = (km: number) => calculate({ vehicles: [{ ...newVehicle(1), swap: true }], km, pending: false, coupon: null });
    expect([3, 8, 15, 30].map((k) => [tot(k).travel, tot(k).total])).toEqual([[1450, 9950], [2200, 10700], [3250, 11750], [5500, 14000]]);
  });
  it('formatação monetária FR/EN', () => {
    expect(money(8500, 'fr')).toBe('85,00 $'); expect(money(8500, 'en')).toBe('$85.00'); expect(money(-850, 'fr')).toBe('−8,50 $'); expect(money(-850, 'en')).toBe('−$8.50');
  });
  it('sem serviço: itens vazios; exclusão swap/mount via normalize', () => {
    expect(calculate({ vehicles: [{ ...newVehicle(1), swap: false }], km: 8, pending: false, coupon: null }).rows[0]!.items).toEqual([]);
    const empty = calculate({ vehicles: [newVehicle(1)], km: 8, pending: true, coupon: null });
    expect([empty.started, empty.travel, empty.pending, empty.total]).toEqual([false, 0, false, 0]);
    const begun = calculate({ vehicles: [{ ...newVehicle(1), swap: true }], km: 8, pending: false, coupon: null });
    expect([begun.started, begun.travel]).toEqual([true, 1000 + 1200]);
    const v = normalize({ ...newVehicle(1), swap: true, mount: true, bal: true });
    expect([v.swap, v.mount, v.bal]).toEqual([false, true, false]);
  });
  it('cupons: percentual, valor fixo, expirado, escalonado (indicação) e desconhecido', () => {
    expect(activeDef({ pct: 10 }, '2030-01-01')).toEqual({ pct: 10, amt: 0 });
    expect(activeDef({ amt: 2500, until: '2027-12-31' }, '2028-01-01')).toBeNull();
    expect(activeDef({ steps: [{ pct: 5, until: '2027-03-15' }, { pct: 5, until: '2027-08-02' }] }, '2027-05-01')).toEqual({ pct: 5, amt: 0 });
    expect(resolveCoupon('bienvenue10', { BIENVENUE10: { pct: 10 } }).status).toBe('ok');
    expect(resolveCoupon('x', {}).status).toBe('unknown');
    expect(resolveCoupon('', {}).status).toBe('empty');
    expect(resolveCoupon('A', { A: { pct: 10, until: '2000-01-01' } }).status).toBe('expired');
  });
  it('zona de 100 km e exceção de frota (>10), domingo', () => {
    const v = (n: number) => [{ ...newVehicle(1), qty: n }];
    expect(zoneState(100, false, v(1)).ok).toBe(true);
    expect(zoneState(100.5, false, v(1)).ok).toBe(false);
    expect(zoneState(150, false, v(10)).ok).toBe(false);
    expect(zoneState(150, false, v(11)).ok).toBe(true);
    expect(zoneState(150, true, v(1)).ok).toBe(true);
    expect(isClosedDay('2030-01-06')).toBe(true); expect(isClosedDay('2030-01-07')).toBe(false); expect(isClosedDay('')).toBe(false); expect(isClosedDay('xx')).toBe(false);
  });
  it('rotas por idioma', () => {
    expect(switchLocalePath('/fr/tarifs/', 'en')).toBe('/en/tarifs/'); expect(switchLocalePath('/en/', 'fr')).toBe('/fr/');
    expect(localizedPath('fr', '/tarifs#rabais')).toBe('/fr/tarifs/#rabais'); expect(localizedPath('en', '/')).toBe('/en/');
  });
});
