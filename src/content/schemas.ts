import { z } from 'zod';

/** Texto bilíngue com estrutura equivalente em FR e EN. */
const rich = z.string().min(1).refine(
  (s) => {
    const tags = s.match(/<\/?[a-zA-Z][^>]*>/g) ?? [];
    return tags.every((t) => /^<\/?(b|a)\b/.test(t) && !/on\w+=/i.test(t));
  },
  { message: 'Só <b> e <a> são permitidos no texto rico' },
).refine((s) => !/href="(?!https:\/\/)/.test(s), { message: 'Links no texto rico devem ser https://' });

export const L = z.object({ fr: rich, en: rich, pt: rich, es: rich });
export type LText = z.infer<typeof L>;

const cents = z.number().int().nonnegative();
const category = z.enum(['car', 'suv', 'truck']);

export const commercialSchema = z.object({
  prices: z.object({
    swap: z.record(category, cents),
    bal: z.record(category, cents),
    mount: z.record(category, cents),
    rf: cents,
    plug: cents,
    valve: cents,
    tp: z.object({ install: cents, program: cents, both: cents }),
  }),
  travel: z.object({
    baseCents: cents,
    perKmCents: cents,
    curveFactor: z.number().min(1),
    origin: z.object({ lat: z.number(), lon: z.number() }),
    maxKm: z.number().positive(),
    fleetExceptionOver: z.number().int().positive(),
  }),
  discounts: z.object({
    secondVehiclePct: z.number(),
    fleetPct: z.number(),
    fleetMinVehicles: z.number().int(),
    annualPlanPct: z.number(),
  }),
  limits: z.object({
    maxVehicles: z.number().int().positive(),
    maxQty: z.object({ plug: z.number().int(), valve: z.number().int(), tp: z.number().int() }),
  }),
  hours: z.object({ closedWeekday: z.number().int().min(0).max(6), openHour: z.number(), closeHour: z.number() }),
  garageSimulator: z.object({ fuelCentsPerKm: cents }),
});

const https = z.union([z.literal(''), z.string().url().startsWith('https://')]);
export const siteSchema = z.object({
  name: z.string(),
  demoMode: z.boolean(),
  testMode: z.boolean(),
  phone: z.object({ display: z.string(), e164: z.string().regex(/^\+\d{10,15}$/) }),
  whatsapp: z.string().regex(/^\d{10,15}$/),
  email: z.string().email(),
  social: z.object({ facebook: https, instagram: https, tiktok: https }),
  origin: z.string().url(),
  /** URL de la Edge Function `promo` (Supabase). Vide = fonction désactivée (aucun modal, aucune collecte). */
  promoApi: z.object({ url: z.union([z.literal(''), z.string().url().startsWith('https://')]) }),
});
export type SiteSettings = z.infer<typeof siteSchema>;

export const couponsSchema = z.record(
  z.string().regex(/^[A-Z0-9_-]+$/),
  z.object({
    pct: z.number().min(0).max(100).optional(),
    amt: cents.optional(),
    until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    max: z.number().min(0).max(100).optional(),
    steps: z.array(z.object({ pct: z.number().min(0).max(100), until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() })).optional(),
  }),
);
export type CouponConfig = z.infer<typeof couponsSchema>;

export const navigationSchema = z.object({
  main: z.array(z.object({ href: z.string().startsWith('/'), label: L })),
  cta: z.object({ href: z.string().startsWith('/'), label: L }),
  extra: z.array(z.object({ href: z.string().startsWith('/'), label: L })),
});
export type NavigationItem = z.infer<typeof navigationSchema>['main'][number];

export const faqSchema = z.object({
  groups: z.array(z.object({ id: z.string(), title: L, items: z.array(z.object({ id: z.string(), q: L, a: L })).min(1) })).min(1),
});
export const tipsSchema = z.object({
  law: z.object({ title: L, body: L }),
  summer: z.object({ title: L, items: z.array(L), footer: L }),
  tips: z.array(z.object({ title: L, body: L })),
});
export const advantagesSchema = z.object({ items: z.array(z.object({ title: L, body: L })) });
export const discountsSchema = z.object({
  items: z.array(z.object({ id: z.string().optional(), badge: z.string(), title: L, body: L })),
});
export const servicesSchema = z.object({
  intro: L,
  items: z.array(z.object({ title: L, price: L, body: L })),
});
export const clubSchema = z.object({ intro: L, perks: z.array(z.object({ title: L, body: L })).length(5) });
export const howSchema = z.object({ steps: z.array(L).length(3) });
export const promosSchema = z.object({ items: z.array(z.object({ href: z.string().startsWith('/'), text: L })) });
export const heroSchema = z.object({
  eyebrow: L,
  title: L,
  lead: L,
  primaryCta: L,
  secondaryCta: L,
  facts: z.array(L).min(3),
  startingPrices: z.object({ title: L, items: z.array(z.object({ label: L, cents })), note: L }),
});
export const contactSchema = z.object({ intro: L, zoneHours: L, footerNote: L, footerTagline: L });

const priceCell = z.union([z.object({ cents, plus: z.boolean() }), z.object({ text: L })]);
export const pricingSchema = z.object({
  intro: L,
  groups: z.array(
    z.object({
      title: L,
      rows: z.array(
        z.discriminatedUnion('kind', [
          z.object({ kind: z.literal('byCategory'), label: L, values: z.array(priceCell).length(3) }),
          z.object({ kind: z.literal('single'), label: L, value: priceCell }),
        ]),
      ),
    }),
  ),
  notes: z.array(L),
  notice: z.object({ title: L, body: L }),
});

const strings = z.record(z.string(), z.union([z.string(), z.array(z.string())]));
export const calculatorStringsSchema = z.object({ fr: strings, en: strings, pt: strings, es: strings }).refine(
  (d) => [d.en, d.pt, d.es].every((x) => JSON.stringify(Object.keys(d.fr).sort()) === JSON.stringify(Object.keys(x).sort())),
  { message: 'Chaves FR/EN/PT/ES da calculadora divergem' },
);
const clubStr = z.record(z.string(), z.string());
export const clubStringsSchema = z.object({ fr: clubStr, en: clubStr, pt: clubStr, es: clubStr });

export const uiSchema = z.record(z.string(), L);

export const carouselSchema = z.object({
  items: z.array(
    z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('service'), ref: z.number().int().min(0), service: z.enum(['swap', 'mount', 'repair']), anchor: z.string(), image: z.string().optional(), imageAlt: z.string().optional() }),
      z.object({ kind: z.literal('extra'), extra: z.enum(['rims', 'more', 'tpms']), image: z.string(), imageAlt: z.string(), link: z.string().startsWith('/') }),
      z.object({ kind: z.literal('offer'), ref: z.number().int().min(0), service: z.enum(['plan']).nullable(), link: z.string().startsWith('/') }),
    ]),
  ).min(3),
});

export const termsSchema = z.object({ sections: z.array(z.object({ h: L, p: z.array(L).min(1) })).min(1) });
export const privacySchema = z.object({ sections: z.array(z.object({ h: L, p: z.array(L).min(1) })).min(1) });
