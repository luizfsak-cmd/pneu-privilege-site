// Valida todo o conteúdo (src/content/data) com os schemas Zod. Uso: npm run validate:content
import { getFaq, getPricing, getTips, getServices, getDiscounts, getCarousel, uiKeys, getUi } from '../src/lib/content';

const checks: Array<[string, () => unknown]> = [
  ['faq', getFaq], ['pricing', getPricing], ['tips', getTips], ['services', getServices], ['discounts', getDiscounts], ['carousel', getCarousel],
  ['ui (fr/en)', () => { for (const l of ['fr', 'en'] as const) { const ui = getUi(l); uiKeys().forEach((k) => ui(k)); } }],
];
let failed = 0;
for (const [name, fn] of checks) {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.error(`FAIL ${name}: ${(e as Error).message}`); }
}
process.exit(failed ? 1 : 0);
