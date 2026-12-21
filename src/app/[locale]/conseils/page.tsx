import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/PageHeader';
import { RichText } from '@/components/ui/RichText';
import { getTips, getUi } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';
import styles from './conseils.module.css';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'conseils');
}

export default async function ConseilsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  const tips = getTips();
  const groups = [
    { id: 'quotidien', title: ui('tips.group1'), items: tips.tips.slice(0, 3) },
    { id: 'entreposage', title: ui('tips.group2'), items: tips.tips.slice(3) },
  ];
  return (
    <>
      <PageHeader locale={locale} title={ui('title.conseils')} lead={ui('tips.intro')} />
      <section className="section" aria-labelledby="law-h">
        <div className={`container ${styles.pair}`}>
          <h2 id="law-h" className="sr-only">{ui('tips.group0')}</h2>
          <div className="notice">
            <p className="ntitle">{tips.law.title[locale]}</p>
            <p><RichText html={tips.law.body[locale]} /></p>
          </div>
          <div className="notice">
            <p className="ntitle">{tips.summer.title[locale]}</p>
            <ul>{tips.summer.items.map((i) => <li key={i.fr}><RichText html={i[locale]} /></li>)}</ul>
            <p><RichText html={tips.summer.footer[locale]} /></p>
          </div>
        </div>
      </section>
      {groups.map((g) => (
        <section key={g.id} className="section" aria-labelledby={`${g.id}-h`}>
          <div className="container">
            <h2 id={`${g.id}-h`} className="rib">{g.title}</h2>
            <ul className={styles.tips}>
              {g.items.map((t) => <li key={t.title.fr}><h3>{t.title[locale]}</h3><p><RichText html={t.body[locale]} /></p></li>)}
            </ul>
          </div>
        </section>
      ))}
    </>
  );
}
