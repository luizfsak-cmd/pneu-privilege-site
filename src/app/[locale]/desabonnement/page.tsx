import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/PageHeader';
import { UnsubClient } from '@/components/promo/UnsubClient';
import { getUi, uiKeys } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'desabonnement', { noindex: true });
}

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  const labels = Object.fromEntries(uiKeys().filter((k) => k.startsWith('unsub.')).map((k) => [k, ui(k)]));
  return (
    <>
      <PageHeader locale={locale} title={ui('title.desabonnement')} lead={ui('desc.desabonnement')} crumb={ui('title.desabonnement')} />
      <section className="section">
        <div className="container" style={{ maxWidth: '40rem' }}>
          <UnsubClient locale={locale} ui={labels} />
        </div>
      </section>
    </>
  );
}
