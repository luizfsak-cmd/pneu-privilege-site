import type { Metadata } from 'next';
import { ClubForm } from '@/components/club/ClubForm';
import { PageHeader } from '@/components/ui/PageHeader';
import { clubStrings, getClub, getUi, site } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';
import styles from './club.module.css';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'club');
}

export default async function ClubPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  const club = getClub();
  return (
    <>
      <PageHeader locale={locale} title={ui('club.title')} lead={club.intro[locale]} crumb={ui('title.club')} />
      <section className="section" aria-labelledby="perks-h">
        <div className="container">
          <h2 id="perks-h" className="rib">{ui('club.perks')}</h2>
          <ul className={styles.perks}>
            {club.perks.map((p) => (
              <li key={p.title.fr}><h3>{p.title[locale]}</h3><p>{p.body[locale]}</p></li>
            ))}
          </ul>
        </div>
      </section>
      <section className="section" aria-label={ui('club.join')}>
        <div className="container">
          <ClubForm
            locale={locale}
            strings={clubStrings[locale]}
            whatsapp={site.whatsapp}
            demo={site.demoMode}
            labels={{ join: ui('club.join'), name: ui('club.name'), phone: ui('club.phone'), veh: ui('club.veh'), size: ui('club.size'), consent: ui('club.consent'), reminders: ui('club.reminders'), fine: ui('club.fine'), send: ui('club.send'), copy: ui('club.copy'), demo: ui('club.demoNote'), demoToast: ui('toastDemo') }}
          />
        </div>
      </section>
    </>
  );
}
