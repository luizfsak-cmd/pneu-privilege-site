import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/PageHeader';
import { VerifyClient } from '@/components/promo/VerifyClient';
import { getUi, uiKeys } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'verifier', { noindex: true });
}

export default async function Page({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  const labels = Object.fromEntries(uiKeys().filter((k) => k.startsWith('verify.')).map((k) => [k, ui(k)]));
  return (
    <>
      <PageHeader locale={locale} title={ui('title.verifier')} lead={ui('desc.verifier')} crumb={ui('title.verifier')} />
      <section className="section">
        <div className="container" style={{ maxWidth: '40rem' }}>
          <VerifyClient locale={locale} ui={labels} />
        </div>
      </section>
    </>
  );
}
