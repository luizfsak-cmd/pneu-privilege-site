/**
 * Testes de caracterização: a nova engine TypeScript deve produzir exatamente os mesmos
 * resultados que o site legado (fixtures geradas a partir de _legacy/index.html / tag legacy-static-v2026-12-21c).
 */
import { describe, expect, it } from 'vitest';
import legacy from '../fixtures/legacy-calc.json';
import haversine from '../fixtures/legacy-haversine.json';
import { calculate, normalize, straightKm } from '@/lib/calculator';
import type { CalcInput, Vehicle } from '@/lib/calculator';

type Case = { input: { name: string; vehicles: Vehicle[]; km: number; pending: boolean; coupon: CalcInput['coupon'] }; output: Record<string, any> };

describe('engine vs. comportamento legado', () => {
  for (const c of legacy as unknown as Case[]) {
    it(c.input.name, () => {
      const vehicles = c.input.vehicles.map((v) => normalize(v));
      const r = calculate({ vehicles, km: c.input.km, pending: c.input.pending, coupon: c.input.coupon });
      // Exceção intencional (2026-12-23): sem nenhum serviço escolhido o deslocamento fica zerado (o legado cobrava).
      const o = { ...c.output } as Record<string, any>;
      if ((o.rows as { items: unknown[] }[]).every((x) => x.items.length === 0)) Object.assign(o, { total: 0, total1: 0, total2: 0, travel: 0, pending: false });
      expect({ total: r.total, total1: r.total1, total2: r.total2, travel: r.travel, kmr: r.kmr, pending: r.pending, services: r.services, hasPlan: r.hasPlan, coupon: r.coupon, onreq: r.onreq })
        .toEqual({ total: o.total, total1: o.total1, total2: o.total2, travel: o.travel, kmr: o.kmr, pending: o.pending, services: o.services, hasPlan: o.hasPlan, coupon: o.coupon, onreq: o.onreq });
      expect(r.rows.map((x) => ({ i: x.i, sub: x.sub, S: x.S, disc: x.disc, kind: x.kind, d1: x.d1, d2: x.d2, net1: x.net1, net2: x.net2, net: x.net, planLost: !!x.planLost, items: x.items.map((it) => ({ k: it.k, q: it.q, c: it.c, s: !!it.s })) })))
        .toEqual(o.rows);
    });
  }
  it('haversine ×1,2 idêntico ao legado', () => {
    for (const p of haversine as { lat: number; lon: number; km: number }[]) expect(straightKm(p.lat, p.lon)).toBe(p.km);
  });
});
