import type { Metadata } from 'next';
import { getUi, site } from '@/lib/content';
import { localizedPath } from '@/lib/i18n/paths';
import type { Locale } from '@/types';
import { LOCALES, LOCALE_META } from '@/types';

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
export const absoluteUrl = (path: string) => `${site.origin}${BASE_PATH}${path}`;

/** Metadados por idioma e por página: título, descrição, canonical, hreflang e Open Graph. */
export function pageMetadata(locale: Locale, page: string, opts: { noindex?: boolean } = {}): Metadata {
  const ui = getUi(locale);
  const key = page || 'home';
  const title = ui(`title.${key}`);
  const full = key === 'home' ? title : `${title} | ${site.name}`;
  const description = ui(`desc.${key}`);
  const path = localizedPath(locale, `/${page}`);
  return {
    metadataBase: new URL(site.origin),
    title: { absolute: full },
    description,
    // Test mode: noindex,nofollow tant que le site est présenté comme une démonstration
    robots: site.testMode || opts.noindex ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: absoluteUrl(path),
      languages: {
        ...Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].hreflang, absoluteUrl(localizedPath(l, `/${page}`))])),
        'x-default': absoluteUrl(localizedPath('fr', `/${page}`)),
      },
    },
    openGraph: {
      type: 'website',
      siteName: site.name,
      title: full,
      description,
      url: absoluteUrl(path),
      locale: LOCALE_META[locale].og,
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => LOCALE_META[l].og),
    },
    icons: { icon: `${BASE_PATH}/icon.webp` },
  };
}
