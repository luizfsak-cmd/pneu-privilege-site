import type { Metadata } from 'next';
import { Hero } from '@/components/home/Hero';
import { Benefits, CalcTeaser, ClubTeaser, FaqPreview, FinalCta, HowItWorks, PromoTiles } from '@/components/home/Sections';
import { PriceStrip } from '@/components/home/PriceStrip';
import { HomeCarousel } from '@/components/home/HomeCarousel';
import { pageMetadata } from '@/lib/seo/metadata';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return pageMetadata((await params).locale, '');
}

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return (
    <>
      <Hero locale={locale} />
      <PriceStrip locale={locale} />
      <HomeCarousel locale={locale} />
      <HowItWorks locale={locale} />
      <Benefits locale={locale} />
      <CalcTeaser locale={locale} />
      <PromoTiles locale={locale} />
      <ClubTeaser locale={locale} />
      <FaqPreview locale={locale} />
      <FinalCta locale={locale} />
    </>
  );
}
