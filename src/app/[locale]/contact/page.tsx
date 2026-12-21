import type { Metadata } from 'next';
import { ContactLink } from '@/components/ui/ContactLink';
import { PageHeader } from '@/components/ui/PageHeader';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { LocalizedLink } from '@/components/ui/LocalizedLink';
import { getContact, getNavigation, getUi, site } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';
import styles from './contact.module.css';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'contact');
}

export default async function ContactPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  const contact = getContact();
  return (
    <>
      <PageHeader locale={locale} title={ui('title.contact')} lead={contact.intro[locale]} />
      <section className="section" aria-label={ui('title.contact')}>
        <div className={`container ${styles.grid}`}>
          <div>
            <ContactLink kind="tel" ui={ui} className={styles.phone}>{site.phone.display}</ContactLink>
            <div className={styles.btns}>
              <ContactLink kind="wa" ui={ui} className="btn fill">WhatsApp</ContactLink>
              <ContactLink kind="mail" ui={ui} className="btn line">{site.email}</ContactLink>
            </div>
            <p className={styles.hours}><b>{ui('contact.hours')}</b><br />{contact.zoneHours[locale]}</p>
            <p><LocalizedLink locale={locale} href="/calculateur" className="btn fill">{getNavigation().cta.label[locale]}</LocalizedLink></p>
          </div>
          <div>
            <h2 className="rib">{ui('contact.follow')}</h2>
            <SocialLinks big urls={site.social} label={ui('social')} soonLabel={ui('soon')} soonMessage={ui('toastSoon')} />
          </div>
        </div>
      </section>
    </>
  );
}
