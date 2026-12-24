import { describe, expect, it } from 'vitest';
import fixtures from '../fixtures/legacy-messages.json';
import { buildMessage, newVehicle, normalize, resolveCoupon } from '@/lib/calculator';
import type { MessageInput, Vehicle } from '@/lib/calculator';
import { coupons, site } from '@/lib/content';
import type { Locale } from '@/types';

type Spec = { name: string; spec: { form: Record<string, any>; km: number | null; acts: any[]; coupon?: string }; fr: string; en: string };

/** Reproduz as ações de UI do legado como estado estruturado. */
function build(spec: Spec['spec']): { vehicles: Vehicle[]; km: number; pending: boolean; code: string } {
  const vehicles: Vehicle[] = [{ ...newVehicle(1), swap: true }];
  for (const a of spec.acts) {
    if (a[0] === 'add') vehicles.push({ ...newVehicle(vehicles.length + 1), swap: true });
    else {
      const v = vehicles[a[1] - 1]!;
      if (a[0] === 'cat') v.cat = a[2];
      else if (a[0] === 'chk') {
        if (a[2] === 'tp_dummy') continue;
        const k = a[2] as 'mount' | 'rf' | 'plug' | 'bal' | 'plan' | 'sys';
        v[k] = !v[k];
        if (k === 'mount' && v.mount) v.swap = false;
        if (k === 'sys' && v.sys) { v.tp = ''; v.valve = false; }
      } else if (a[0] === 'num') (v as any)[a[2]] = a[3];
      else if (a[0] === 'qty') v.qty = a[2];
    }
    vehicles.forEach((v, i) => { vehicles[i] = normalize(v); });
  }
  return { vehicles, km: spec.km ?? 8, pending: spec.km == null, code: spec.coupon ?? '' };
}

describe('mensagens WhatsApp/e-mail vs. legado', () => {
  for (const f of fixtures as unknown as Spec[]) {
    for (const locale of ['fr', 'en'] as const) {
      it(`${f.name} (${locale})`, () => {
        const { vehicles, km, pending, code } = build(f.spec);
        const cr = code ? resolveCoupon(code, { ...coupons, DEMO10: { pct: 10 } }) : null;
        const sp = f.spec.form;
        const input: MessageInput = {
          locale, vehicles, km, pending,
          kmSrc: 'manual',
          coupon: cr && cr.status === 'ok' ? cr.coupon : null,
          pendingCode: cr && cr.status === 'unknown' ? cr.code : '',
          form: { name: sp.name ?? '', date: sp.date ?? '', time: sp.time ?? 0, notes: sp.notes ?? '', ref: sp.ref ?? '', refPhone: sp.refphone ?? '' },
          fullAddress: sp.addr + (sp.post ? ', ' + sp.post : ''),
          addressConfirmed: false,
          location: null,
        };
        expect(buildMessage(input)).toBe(f[locale]);
      });
    }
  }
  it('site em modo demonstração', () => expect(site.demoMode).toBe(true));
});
