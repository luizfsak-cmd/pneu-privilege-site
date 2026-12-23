import type { Metadata } from 'next';
import { SignupForm } from '@/components/signup/SignupForm';
import { PageHeader } from '@/components/ui/PageHeader';
import { getUi, site } from '@/lib/content';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, 'inscription');
}

export default async function InscriptionPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const ui = getUi(locale);
  const k = (s: string) => ui(`signup.${s}`);
  return (
    <>
      <PageHeader locale={locale} title={k('title')} lead={k('lead')} crumb={ui('title.inscription')} />
      <section className="section" aria-label={k('form')}>
        <div className="container">
          <SignupForm
            locale={locale}
            whatsapp={site.whatsapp}
            demo={site.demoMode}
            labels={{ form: k('form'), name: k('name'), phone: k('phone'), street: k('street'), number: k('number'), vehicles: k('vehicles'), vCar: k('v.car'), vSuv: k('v.suv'), vTruck: k('v.truck'), consent: k('consent'), consentLink: k('consentLink'), fine: k('fine'), send: k('send'), copy: k('copy'), bad: k('bad'), copied: k('copied'), demo: ui('club.demoNote'), msgH: k('msg.h'), msgConsent: k('msg.consent'), yes: k('yes') }}
          />
        </div>
      </section>
    </>
  );
}
