/**
 * Núcleo comercial (preços, regras, textos da calculadora, cupons, contatos): leve, usado também no cliente.
 * O restante do conteúdo (FAQ, dicas, etc.) fica em ./index.ts e só é importado em componentes de servidor.
 */
import { calculatorStringsSchema, clubStringsSchema, commercialSchema, couponsSchema, siteSchema } from '@/content/schemas';
import calcStringsJson from '@/content/data/calculator-strings.json';
import clubStringsJson from '@/content/data/club-strings.json';
import commercialJson from '@/content/data/commercial.json';
import couponsJson from '@/content/data/coupons.json';
import siteJson from '@/content/data/site.json';

// NEXT_PUBLIC_E2E_REAL_LINKS=1 (só no build de teste da medição) deixa os links tel:/mailto:/wa.me ativos para testar os eventos de contato.
const parsedSite = siteSchema.parse(siteJson);
export const site = process.env.NEXT_PUBLIC_E2E_REAL_LINKS === '1' ? { ...parsedSite, demoMode: false } : parsedSite;
export const commercial = commercialSchema.parse(commercialJson);
export const coupons = couponsSchema.parse(couponsJson);
export const calculatorStrings = calculatorStringsSchema.parse(calcStringsJson);
export const clubStrings = clubStringsSchema.parse(clubStringsJson);
