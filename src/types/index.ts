export type Locale = 'fr' | 'en' | 'pt' | 'es';
/** Ordem do seletor. O francês é o idioma padrão (Québec). */
export const LOCALES: readonly Locale[] = ['fr', 'en', 'pt', 'es'] as const;
export const DEFAULT_LOCALE: Locale = 'fr';
export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);

/** Metadados por idioma: nome nativo, código curto, <html lang>, hreflang e Open Graph. */
export const LOCALE_META: Record<Locale, { native: string; short: string; htmlLang: string; hreflang: string; og: string }> = {
  fr: { native: 'Français', short: 'FR', htmlLang: 'fr-CA', hreflang: 'fr-CA', og: 'fr_CA' },
  en: { native: 'English', short: 'EN', htmlLang: 'en-CA', hreflang: 'en-CA', og: 'en_CA' },
  pt: { native: 'Português', short: 'PT', htmlLang: 'pt-BR', hreflang: 'pt-BR', og: 'pt_BR' },
  es: { native: 'Español', short: 'ES', htmlLang: 'es', hreflang: 'es', og: 'es_LA' },
};

export type Category = 'car' | 'suv' | 'truck';
export type TpKind = '' | 'install' | 'program' | 'both';
