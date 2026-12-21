import type { MetadataRoute } from 'next';
import { site } from '@/lib/content';
import { absoluteUrl } from '@/lib/seo/metadata';

export const dynamic = 'force-static';

/** Pendant le mode test, on bloque l'indexation (en plus de la balise meta noindex,nofollow). */
export default function robots(): MetadataRoute.Robots {
  return site.testMode
    ? { rules: { userAgent: '*', disallow: '/' } }
    : { rules: { userAgent: '*', allow: '/' }, sitemap: absoluteUrl('/sitemap.xml') };
}
