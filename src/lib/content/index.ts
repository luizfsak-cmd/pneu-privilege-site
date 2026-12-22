/**
 * Camada de acesso ao conteúdo. Os componentes só importam daqui.
 * Hoje lê JSON validado com Zod (src/content/data). Para conectar um CMS Git-based
 * (Decap, Tina, MDX) basta trocar as funções `load*` mantendo as assinaturas públicas.
 */
import {
  advantagesSchema, carouselSchema, clubSchema, contactSchema,
  discountsSchema, faqSchema, heroSchema, howSchema, navigationSchema, pricingSchema, promosSchema,
  servicesSchema, tipsSchema, uiSchema, privacySchema, termsSchema,
} from '@/content/schemas';
import type { LText } from '@/content/schemas';
import type { Locale } from '@/types';

export * from './core';

import advantagesJson from '@/content/data/advantages.json';
import carouselJson from '@/content/data/carousel.json';
import clubJson from '@/content/data/club.json';
import contactJson from '@/content/data/contact.json';
import discountsJson from '@/content/data/discounts.json';
import faqJson from '@/content/data/faq.json';
import heroJson from '@/content/data/hero.json';
import howJson from '@/content/data/how.json';
import navigationJson from '@/content/data/navigation.json';
import pricingJson from '@/content/data/pricing.json';
import promosJson from '@/content/data/promos.json';
import servicesJson from '@/content/data/services.json';
import tipsJson from '@/content/data/tips.json';
import privacyJson from '@/content/data/privacy.json';
import termsJson from '@/content/data/terms.json';
import uiJson from '@/content/data/ui.json';


const navigation = navigationSchema.parse(navigationJson);
const faq = faqSchema.parse(faqJson);
const tips = tipsSchema.parse(tipsJson);
const privacy = privacySchema.parse(privacyJson);
const terms = termsSchema.parse(termsJson);
const advantages = advantagesSchema.parse(advantagesJson);
const discounts = discountsSchema.parse(discountsJson);
const services = servicesSchema.parse(servicesJson);
const club = clubSchema.parse(clubJson);
const how = howSchema.parse(howJson);
const promos = promosSchema.parse(promosJson);
const hero = heroSchema.parse(heroJson);
const contact = contactSchema.parse(contactJson);
const pricing = pricingSchema.parse(pricingJson);

/** Escolhe o idioma de um texto bilíngue. */
export const t = (l: LText, locale: Locale): string => l[locale];

export const getNavigation = () => navigation;
export const getFaq = () => faq;
export const getTips = () => tips;
export const getPrivacy = () => privacy;
export const getTerms = () => terms;
export const getAdvantages = () => advantages;
export const getDiscounts = () => discounts;
export const getServices = () => services;
export const getClub = () => club;
export const getHowItWorks = () => how;
export const getPromos = () => promos;
export const getHero = () => hero;
export const getContact = () => contact;
export const getPricing = () => pricing;

const carousel = carouselSchema.parse(carouselJson);
export const getCarousel = () => carousel;

const ui = uiSchema.parse(uiJson);
/** Textos de interface (menu, rótulos, botões) no idioma pedido. Chaves ausentes lançam erro (detectado em build/teste). */
export function getUi(locale: Locale) {
  return (key: string, vars?: Record<string, string | number>): string => {
    const e = ui[key];
    if (!e) throw new Error(`Texto de interface ausente: ${key}`);
    let s: string = e[locale];
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
    return s;
  };
}
export type UiFn = ReturnType<typeof getUi>;
export const uiKeys = () => Object.keys(ui);
