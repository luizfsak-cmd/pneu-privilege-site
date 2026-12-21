export type Locale = 'fr' | 'en';
export const LOCALES: readonly Locale[] = ['fr', 'en'] as const;
export const DEFAULT_LOCALE: Locale = 'fr';
export const isLocale = (v: string): v is Locale => v === 'fr' || v === 'en';

export type Category = 'car' | 'suv' | 'truck';
export type TpKind = '' | 'install' | 'program' | 'both';
