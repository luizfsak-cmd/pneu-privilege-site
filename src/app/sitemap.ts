import type { MetadataRoute } from 'next';
import { localizedPath, PAGES } from '@/lib/i18n/paths';
import { absoluteUrl } from '@/lib/seo/metadata';
import { LOCALES, LOCALE_META } from '@/types';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((p) =>
    LOCALES.map((l) => ({
      url: absoluteUrl(localizedPath(l, `/${p}`)),
      alternates: { languages: Object.fromEntries(LOCALES.map((x) => [LOCALE_META[x].hreflang, absoluteUrl(localizedPath(x, `/${p}`))])) },
    })),
  );
}
