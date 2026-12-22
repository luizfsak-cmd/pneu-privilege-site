/** Modelos de e-mail FR/EN. Os e-mails de verificação e de cupom são transacionais (pedidos pelo cliente). */
export type Lang = 'fr' | 'en';
export interface Sender { businessName: string; address: string; contactEmail: string }
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const T = {
  fr: {
    verifySubject: 'Confirmez votre courriel — Pneu Privilège',
    verifyHi: (n: string) => `Bonjour ${n},`,
    verifyBody: 'Merci de votre intérêt! Confirmez votre adresse courriel pour recevoir votre code promotionnel personnel (10 % de rabais sur votre premier service à domicile).',
    verifyBtn: 'Confirmer mon courriel',
    verifyNote: 'Ce lien est valide 48 heures. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.',
    couponSubject: 'Votre code promotionnel Pneu Privilège',
    couponBody: (pct: number) => `Voici votre code personnel : ${pct} % de rabais sur votre premier service à domicile. Il est à usage unique et lié à votre compte.`,
    couponBtn: 'Utiliser mon code dans le calculateur',
    referral: 'Votre code de recommandation personnel (5 % par client recommandé qui réalise un service) :',
    marketing: 'Vous avez choisi de recevoir nos offres. Vous pouvez vous désabonner en tout temps :',
    unsub: 'Me désabonner',
    sender: 'Expéditeur',
  },
  en: {
    verifySubject: 'Confirm your email — Pneu Privilège',
    verifyHi: (n: string) => `Hello ${n},`,
    verifyBody: 'Thanks for your interest! Confirm your email address to receive your personal promo code (10% off your first at-home service).',
    verifyBtn: 'Confirm my email',
    verifyNote: 'This link is valid for 48 hours. If you did not make this request, ignore this message.',
    couponSubject: 'Your Pneu Privilège promo code',
    couponBody: (pct: number) => `Here is your personal code: ${pct}% off your first at-home service. It is single-use and tied to your account.`,
    couponBtn: 'Use my code in the calculator',
    referral: 'Your personal referral code (5% per referred customer who completes a service):',
    marketing: 'You chose to receive our offers. You can unsubscribe at any time:',
    unsub: 'Unsubscribe',
    sender: 'Sender',
  },
} as const;

function frame(lang: Lang, s: Sender, inner: string): string {
  const t = T[lang];
  return `<!doctype html><html lang="${lang}"><body style="margin:0;background:#0b0b0c;font-family:Arial,Helvetica,sans-serif;color:#f4f1e8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px"><table role="presentation" width="560" style="max-width:560px;background:#17191c;border-top:4px solid #ffd326;border-radius:6px"><tr><td style="padding:28px">${inner}<hr style="border:0;border-top:1px solid #2f3236;margin:24px 0"><p style="font-size:12px;color:#b4b5ba;margin:0">${t.sender} : ${esc(s.businessName)}, ${esc(s.address)} — ${esc(s.contactEmail)}</p></td></tr></table></td></tr></table></body></html>`;
}
const button = (href: string, label: string) => `<p><a href="${esc(href)}" style="display:inline-block;background:#ffd326;color:#0b0b0c;font-weight:700;text-decoration:none;padding:14px 22px;border-radius:4px">${esc(label)}</a></p>`;

export function verificationEmail(lang: Lang, s: Sender, firstName: string, link: string) {
  const t = T[lang];
  return { subject: t.verifySubject, html: frame(lang, s, `<p>${t.verifyHi(esc(firstName))}</p><p>${t.verifyBody}</p>${button(link, t.verifyBtn)}<p style="font-size:13px;color:#b4b5ba">${t.verifyNote}</p>`) };
}

export function couponEmail(lang: Lang, s: Sender, o: { firstName: string; code: string; pct: number; calcLink: string; referralCode: string | null; unsubLink: string | null }) {
  const t = T[lang];
  const ref = o.referralCode ? `<p>${t.referral}<br><b style="font-size:18px;color:#ffd326">${esc(o.referralCode)}</b></p>` : '';
  const unsub = o.unsubLink ? `<p style="font-size:13px;color:#b4b5ba">${t.marketing} <a href="${esc(o.unsubLink)}" style="color:#69c8f5">${t.unsub}</a></p>` : '';
  return { subject: t.couponSubject, html: frame(lang, s, `<p>${t.verifyHi(esc(o.firstName))}</p><p>${t.couponBody(o.pct)}</p><p style="font-size:26px;letter-spacing:2px;font-weight:700;color:#ffd326;margin:12px 0">${esc(o.code)}</p>${button(o.calcLink, t.couponBtn)}${ref}${unsub}`) };
}
