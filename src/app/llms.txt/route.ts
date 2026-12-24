import commercial from '@/content/data/commercial.json';
import { getContact, getPricing, getUi, site } from '@/lib/content';
import { localizedPath } from '@/lib/i18n/paths';
import { absoluteUrl } from '@/lib/seo/metadata';
import { LOCALES } from '@/types';

export const dynamic = 'force-static';

const clean = (s: string) => s.replace(/\s*\*+$/, '').trim();
const money = (c: number) => `${(c / 100).toFixed(2).replace(/\.00$/, '')} $ CAD`;

/**
 * llms.txt (proposta comunitária, opcional): resumo factual em Markdown para modelos de linguagem.
 * Não garante indexação nem recomendação por nenhuma IA. Gerado do mesmo conteúdo do site (preços, horários, FAQ), em francês e inglês.
 */
export function GET() {
  const fr = getUi('fr');
  const contact = getContact();
  const pricing = getPricing();
  const live = !site.demoMode && !site.testMode;
  const lines: string[] = [
    `# ${site.name}`,
    '',
    `> ${fr('seo.desc.home')}`,
    `> ${getUi('en')('seo.desc.home')}`,
    '',
    `${site.name} est un service mobile de changement de pneus à domicile (Montréal et environs, jusqu'à ${commercial.travel.maxKm} km du point de départ). Les services sont rendus à l'adresse du client; il n'y a pas de magasin ni de comptoir. / ${site.name} is a mobile tire service that comes to the customer's address (Montréal area, up to ${commercial.travel.maxKm} km from the starting point). There is no storefront.`,
    '',
    '## Faits / Facts',
    `- Zone / Service area: ${contact.zoneHours.fr} / ${contact.zoneHours.en}`,
    `- Langues du site / Site languages: français (défaut), English, Português, Español`,
    `- Devise / Currency: CAD; taxes en sus si applicables / plus taxes if applicable`,
    `- Déplacement / Travel fee: ${money(commercial.travel.baseCents)} + ${money(commercial.travel.perKmCents)} / km, une fois par adresse / once per address`,
    ...(live ? [`- Contact: ${site.phone.display}, ${site.email}`] : ['- Contact: voir le site / see the website']),
    '',
    '## Tarifs de départ / Starting prices',
  ];
  for (const g of pricing.groups) {
    for (const r of g.rows) {
      if (r.kind === 'byCategory') {
        const v = r.values.flatMap((x) => ('cents' in x ? [x] : []));
        if (v.length && !v.some((x) => x.plus)) lines.push(`- ${clean(r.label.fr)} / ${clean(r.label.en)}: ${v.map((x) => money(x.cents)).join(' | ')} (auto | VUS-SUV | camionnette-pickup)`);
      } else if ('cents' in r.value) lines.push(`- ${clean(r.label.fr)} / ${clean(r.label.en)}: ${money(r.value.cents)}`);
    }
  }
  lines.push('', '## Pages');
  for (const l of LOCALES) {
    lines.push(`- [${getUi(l)('title.home')}](${absoluteUrl(localizedPath(l, '/'))}): ${l}`);
  }
  for (const [p, label] of [['services', 'Services'], ['tarifs', 'Tarifs / Prices'], ['calculateur', 'Calculateur / Calculator'], ['faq', 'FAQ'], ['conseils', 'Conseils / Tips'], ['contact', 'Contact']] as const) {
    lines.push(`- [${label}](${absoluteUrl(localizedPath('fr', `/${p}`))}) · [EN](${absoluteUrl(localizedPath('en', `/${p}`))})`);
  }
  return new Response(lines.join('\n') + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
