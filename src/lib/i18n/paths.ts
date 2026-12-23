import type { Locale } from '@/types';
import { DEFAULT_LOCALE, LOCALES } from '@/types';

/** Rotas de página (idênticas em FR e EN para preservar a página equivalente ao trocar de idioma). */
export const PAGES = ['', 'services', 'tarifs', 'calculateur', 'club', 'conseils', 'faq', 'contact', 'confidentialite', 'conditions', 'inscription'] as const;
export type PageSlug = (typeof PAGES)[number];

/** '/tarifs#x' -> '/fr/tarifs/#x' (barra final por causa de trailingSlash). */
export function localizedPath(locale: Locale, href: string): string {
  const [pathAndQuery = '', hash] = href.split('#');
  const [path = '', query] = pathAndQuery.split('?');
  const clean = path.replace(/^\/+|\/+$/g, '');
  const base = `/${locale}/${clean ? clean + '/' : ''}`;
  return base + (query ? `?${query}` : '') + (hash ? `#${hash}` : '');
}

/** Troca o idioma mantendo a página: '/fr/tarifs/' -> '/en/tarifs/'. */
export function switchLocalePath(pathname: string, to: Locale): string {
  const segs = pathname.split('/').filter(Boolean);
  if (segs[0] && (LOCALES as readonly string[]).includes(segs[0])) segs.shift();
  return `/${to}/${segs.length ? segs.join('/') + '/' : ''}`;
}

export function pageFromPathname(pathname: string): string {
  const segs = pathname.split('/').filter(Boolean);
  if (segs[0] && (LOCALES as readonly string[]).includes(segs[0])) segs.shift();
  return segs[0] ?? '';
}

export { DEFAULT_LOCALE };
