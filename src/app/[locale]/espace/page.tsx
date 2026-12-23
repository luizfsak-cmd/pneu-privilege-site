import type { Metadata } from 'next';
import { SpaceClient } from '@/components/space/SpaceClient';
import { PageHeader } from '@/components/ui/PageHeader';
import { getUi, uiKeys } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'espace', { noindex: true });
}

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  const labels = Object.fromEntries(uiKeys().filter((k) => k.startsWith('space.')).map((k) => [k, ui(k)]));
  return (
    <>
      <PageHeader locale={locale} title={ui('title.espace')} lead={ui('space.lead')} crumb={ui('title.espace')} />
      <section className="section">
        <div className="container" style={{ maxWidth: '52rem' }}>
          <SpaceClient locale={locale} ui={labels} />
        </div>
      </section>
    </>
  );
}
