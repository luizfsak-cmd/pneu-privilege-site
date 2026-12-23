/** Modelos de e-mail FR/EN/PT/ES (idioma escolhido pelo cliente). Os e-mails de verificação e de cupom são transacionais (pedidos pelo cliente). */
export type Lang = 'fr' | 'en' | 'pt' | 'es';
export const LANGS: readonly Lang[] = ['fr', 'en', 'pt', 'es'];
export const asLang = (v: unknown): Lang => (typeof v === 'string' && (LANGS as readonly string[]).includes(v) ? (v as Lang) : 'fr');
const HTML_LANG: Record<Lang, string> = { fr: 'fr-CA', en: 'en-CA', pt: 'pt-BR', es: 'es' };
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
  pt: {
    verifySubject: 'Confirme o seu e-mail — Pneu Privilège',
    verifyHi: (n: string) => `Olá, ${n},`,
    verifyBody: 'Obrigado pelo seu interesse! Confirme o seu endereço de e-mail para receber o seu código promocional pessoal (10 % de desconto no seu primeiro serviço a domicílio).',
    verifyBtn: 'Confirmar meu e-mail',
    verifyNote: 'Este link é válido por 48 horas. Se você não fez este pedido, ignore esta mensagem.',
    couponSubject: 'Seu código promocional Pneu Privilège',
    couponBody: (pct: number) => `Aqui está o seu código pessoal: ${pct} % de desconto no seu primeiro serviço a domicílio. É de uso único e vinculado à sua conta.`,
    couponBtn: 'Usar meu código na calculadora',
    referral: 'Seu código de indicação pessoal (5 % por cliente indicado que realizar um serviço):',
    marketing: 'Você escolheu receber as nossas ofertas. Pode cancelar a inscrição a qualquer momento:',
    unsub: 'Cancelar inscrição',
    sender: 'Remetente',
  },
  es: {
    verifySubject: 'Confirme su correo electrónico — Pneu Privilège',
    verifyHi: (n: string) => `Hola, ${n}:`,
    verifyBody: '¡Gracias por su interés! Confirme su dirección de correo electrónico para recibir su código promocional personal (10 % de descuento en su primer servicio a domicilio).',
    verifyBtn: 'Confirmar mi correo',
    verifyNote: 'Este enlace es válido por 48 horas. Si usted no hizo esta solicitud, ignore este mensaje.',
    couponSubject: 'Su código promocional de Pneu Privilège',
    couponBody: (pct: number) => `Aquí está su código personal: ${pct} % de descuento en su primer servicio a domicilio. Es de un solo uso y está vinculado a su cuenta.`,
    couponBtn: 'Usar mi código en la calculadora',
    referral: 'Su código de recomendación personal (5 % por cada cliente recomendado que realice un servicio):',
    marketing: 'Usted eligió recibir nuestras ofertas. Puede darse de baja en cualquier momento:',
    unsub: 'Darme de baja',
    sender: 'Remitente',
  },
} as const;

function frame(lang: Lang, s: Sender, inner: string): string {
  const t = T[lang];
  return `<!doctype html><html lang="${HTML_LANG[lang]}"><body style="margin:0;background:#0b0b0c;font-family:Arial,Helvetica,sans-serif;color:#f4f1e8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px"><table role="presentation" width="560" style="max-width:560px;background:#17191c;border-top:4px solid #ffd326;border-radius:6px"><tr><td style="padding:28px">${inner}<hr style="border:0;border-top:1px solid #2f3236;margin:24px 0"><p style="font-size:12px;color:#b4b5ba;margin:0">${t.sender} : ${esc(s.businessName)}, ${esc(s.address)} — ${esc(s.contactEmail)}</p></td></tr></table></td></tr></table></body></html>`;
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

// ── Fatura (transacional): o PDF segue em anexo, sempre em francês (exigência do Québec); o texto do e-mail segue o idioma do cliente.
const INV = {
  fr: { subject: (n: string) => `Votre facture ${n} — Pneu Privilège`, hi: (n: string) => `Bonjour ${n},`, body: (n: string, total: string) => `Voici votre facture ${n} (total : ${total}). Elle est jointe à ce message en PDF.`, space: 'Vous pouvez aussi la retrouver dans votre espace client :', btn: 'Ouvrir mon espace client', thanks: 'Merci de votre confiance !' },
  en: { subject: (n: string) => `Your invoice ${n} — Pneu Privilège`, hi: (n: string) => `Hello ${n},`, body: (n: string, total: string) => `Here is your invoice ${n} (total: ${total}). The PDF is attached (in French, as required in Québec).`, space: 'You can also find it in your customer area:', btn: 'Open my customer area', thanks: 'Thank you for your trust!' },
  pt: { subject: (n: string) => `Sua fatura ${n} — Pneu Privilège`, hi: (n: string) => `Olá ${n},`, body: (n: string, total: string) => `Segue sua fatura ${n} (total: ${total}). O PDF está anexado (em francês, como exigido em Québec).`, space: 'Você também pode encontrá-la no seu espaço do cliente:', btn: 'Abrir meu espaço do cliente', thanks: 'Obrigado pela confiança!' },
  es: { subject: (n: string) => `Su factura ${n} — Pneu Privilège`, hi: (n: string) => `Hola ${n},`, body: (n: string, total: string) => `Adjuntamos su factura ${n} (total: ${total}). El PDF va adjunto (en francés, como se exige en Québec).`, space: 'También puede encontrarla en su espacio de cliente:', btn: 'Abrir mi espacio de cliente', thanks: '¡Gracias por su confianza!' },
} as const;

export function invoiceEmail(lang: Lang, s: Sender, o: { name: string; number: string; total: string; spaceLink: string }) {
  const t = INV[lang];
  return { subject: t.subject(o.number), html: frame(lang, s, `<p>${t.hi(esc(o.name))}</p><p>${t.body(esc(o.number), esc(o.total))}</p><p style="font-size:14px;color:#b4b5ba">${t.space}</p>${button(o.spaceLink, t.btn)}<p>${t.thanks}</p>`) };
}
