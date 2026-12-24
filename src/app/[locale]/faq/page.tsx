import type { Metadata } from 'next';
import { FaqExplorer } from '@/components/faq/FaqExplorer';
import { PageHeader } from '@/components/ui/PageHeader';
import { getFaq, getUi } from '@/lib/content';
import { JsonLd } from '@/components/seo/JsonLd';
import { faqGraph } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'faq');
}

export default async function FaqPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  const groups = getFaq().groups.map((g) => ({ id: g.id, title: g.title[locale], items: g.items.map((i) => ({ id: i.id, q: i.q[locale], a: i.a[locale] })) }));
  return (
    <>
      <JsonLd data={faqGraph(locale)} />
      <PageHeader locale={locale} title={ui('title.faq')} />
      <section className="section" aria-label={ui('title.faq')}>
        <div className="container">
          <FaqExplorer groups={groups} labels={{ search: ui('faq.search'), noResult: ui('faq.noResult'), count: ui('faq.count') }} />
        </div>
      </section>
    </>
  );
}
