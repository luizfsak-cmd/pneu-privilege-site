import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/PageHeader';
import { getPrivacy, getUi, site } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'confidentialite');
}

export default async function ConfidentialitePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  return (
    <>
      <PageHeader locale={locale} title={ui('title.confidentialite')} lead={ui('desc.confidentialite')} crumb={ui('title.confidentialite')} />
      <section className="section">
        <div className="container" style={{ maxWidth: '48rem' }}>
          {getPrivacy().sections.map((s, i) => (
            <div key={i} style={{ marginBottom: '2rem' }}>
              <h2 style={{ fontSize: 'var(--fs-2)' }}>{s.h[locale]}</h2>
              {s.p.map((p, j) => <p key={j}>{p[locale].replaceAll('{email}', site.email)}</p>)}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
