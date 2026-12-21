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

export const site = siteSchema.parse(siteJson);
export const commercial = commercialSchema.parse(commercialJson);
export const coupons = couponsSchema.parse(couponsJson);
export const calculatorStrings = calculatorStringsSchema.parse(calcStringsJson);
export const clubStrings = clubStringsSchema.parse(clubStringsJson);
