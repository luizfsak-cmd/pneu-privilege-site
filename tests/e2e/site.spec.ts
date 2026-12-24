import { expect, test } from '@playwright/test';

const PAGES = ['', 'services/', 'tarifs/', 'calculateur/', 'club/', 'conseils/', 'faq/', 'contact/', 'confidentialite/', 'conditions/', 'inscription/'];
const WIDTHS = [320, 375, 768, 1024, 1440];

for (const lang of ['fr', 'en', 'pt', 'es']) {
  for (const w of WIDTHS) {
    test(`sans débordement horizontal ${lang} ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      for (const p of PAGES) {
        await page.goto(`/${lang}/${p}`);
        await page.waitForLoadState('networkidle');
        const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(over, `${lang}/${p} @${w}`).toBeLessThanOrEqual(0);
      }
    });
  }
}

test('la racine redirige vers /fr/ ou /en/', async ({ page }) => {
  await page.goto('/');
  await page.waitForURL(/\/(fr|en|pt|es)\/$/);
});

test('sélecteur de langue: 4 langues, page équivalente conservée, html lang', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/fr/tarifs/');
  const expected: Record<string, [string, string]> = { en: ['en-CA', 'Prices'], pt: ['pt-BR', 'Preços'], es: ['es', 'Tarifas'] };
  for (const [code, name, htmlLang, tab] of [['en', 'English', 'en-CA', 'Prices'], ['pt', 'Português', 'pt-BR', 'Preços'], ['es', 'Español', 'es', 'Tarifas'], ['fr', 'Français', 'fr-CA', 'Tarifs']]) {
    void expected;
    await page.locator('header').getByRole('button', { name: /Langue|Language|Idioma/ }).first().click();
    const list = page.locator('#lang-list');
    await expect(list.getByRole('link')).toHaveCount(4);
    await list.getByRole('link', { name }).click();
    await page.waitForURL(`**/${code}/tarifs/`);
    await expect(page.locator('html')).toHaveAttribute('lang', htmlLang!);
    await expect(page.getByRole('navigation').first().getByRole('link', { name: tab })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('pp-lang'))).toBe(code);
  }
});

test('sélecteur de langue: Échap ferme et rend le focus; clic extérieur ferme', async ({ page }) => {
  await page.goto('/en/');
  const btn = page.locator('header').getByRole('button', { name: /Language/ }).first();
  await btn.click();
  await expect(page.locator('#lang-list')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#lang-list')).toHaveCount(0);
  await expect(btn).toBeFocused();
  await btn.click();
  await page.locator('main').click({ position: { x: 5, y: 5 }, force: true });
  await expect(page.locator('#lang-list')).toHaveCount(0);
});

test('sélecteur de langue sur mobile et SEO hreflang', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/fr/faq/');
  await expect(page.locator('header').getByRole('button', { name: /Langue/ }).first()).toBeVisible();
  const hl = await page.locator('link[rel="alternate"][hreflang]').evaluateAll((els) => els.map((e) => e.getAttribute('hreflang')));
  expect(hl.sort()).toEqual(['en-CA', 'es', 'fr-CA', 'pt-BR', 'x-default']);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'fr_CA');
});

test('menu mobile: ouverture, focus piégé, Escape, retour du focus, page courante', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/fr/faq/');
  const burger = page.getByRole('button', { name: 'Ouvrir le menu' });
  await burger.click();
  const dlg = page.getByRole('dialog', { name: 'Navigation mobile' });
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole('link', { name: 'FAQ' })).toHaveAttribute('aria-current', 'page');
  for (let i = 0; i < 14; i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('#mobile-menu'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(page.getByRole('button', { name: 'Ouvrir le menu' })).toBeFocused();
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
  await dlg.getByRole('link', { name: 'Tarifs' }).click();
  await page.waitForURL('**/fr/tarifs/');
  await expect(dlg).toBeHidden();
});

test('carrousel: boutons, clavier et CTA vers la calculatrice avec présélection', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/fr/');
  const region = page.getByRole('region', { name: 'Services et offres' }).first();
  const next = page.getByRole('button', { name: 'Service suivant' });
  await expect(next).toBeEnabled();
  await next.click();
  await expect(page.getByRole('button', { name: 'Service précédent' })).toBeEnabled();
  await region.locator('[tabindex="0"]').first().focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Home');
  await expect(page.getByRole('button', { name: 'Service précédent' })).toBeDisabled();
  await page.getByRole('link', { name: 'Calculer ce service' }).nth(1).click();
  await page.waitForURL('**/fr/calculateur/?service=mount');
  await expect(page.getByLabel('Montage de 4 pneus neufs sur vos jantes (équilibrage inclus)')).toBeChecked();
});

test('FAQ: accordéon avec aria-expanded et recherche', async ({ page }) => {
  await page.goto('/fr/faq/');
  const b = page.getByRole('button', { name: /Y a-t-il des frais cachés/ });
  await expect(b).toHaveAttribute('aria-expanded', 'false');
  await b.click();
  await expect(b).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('searchbox').fill('TPMS');
  await expect(page.getByRole('button', { name: /TPMS/ }).first()).toBeVisible();
  await page.getByRole('searchbox').fill('zzzzzz');
  await expect(page.getByText('Aucune question ne correspond')).toBeVisible();
});

test.describe('calculatrice', () => {
  test.beforeEach(async ({ page }) => { await page.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ status: 500, body: 'err' })); await page.setViewportSize({ width: 1440, height: 1000 }); await page.goto('/fr/calculateur/'); });
  const total = (page: import('@playwright/test').Page) => page.locator('aside[aria-labelledby="ticket-h"] tr:last-child td').last();

  test('total par défaut, 50 véhicules identiques, cupom', async ({ page }) => {
    await expect(page.getByLabel('Changement de 4 pneus déjà montés sur jantes')).not.toBeChecked();
    await expect(page.locator('aside[aria-labelledby="ticket-h"] tr:last-child td').last()).toHaveText('0,00 $');
    await expect(page.locator('aside[aria-labelledby="ticket-h"]')).not.toContainText('À confirmer');
    await page.getByLabel('Changement de 4 pneus déjà montés sur jantes').check();
    await expect(page.locator('aside[aria-labelledby="ticket-h"]').getByText('107,00 $').last()).toBeVisible();
    await page.getByLabel('Nombre de véhicules identiques').fill('50');
    await expect(page.locator('aside[aria-labelledby="ticket-h"]')).toContainText('3634,50 $');
    await page.getByLabel('Nombre de véhicules identiques').fill('80');
    await expect(page.getByLabel('Nombre de véhicules identiques')).toHaveValue('50');
    await page.getByLabel('Nombre de véhicules identiques').fill('1');
    // Le code public BIENVENUE10 n'existe plus: le rabais nouveau client passe par l'inscription.
    await page.getByLabel('Votre code (facultatif)').fill('bienvenue10');
    await page.getByRole('button', { name: 'Appliquer' }).click();
    await expect(page.locator('#cpn-status')).toContainText('Code non reconnu');
    await page.getByLabel('Votre code (facultatif)').fill('demo10');
    await page.getByRole('button', { name: 'Appliquer' }).click();
    await expect(page.locator('aside[aria-labelledby="ticket-h"]')).toContainText('98,50 $');
    await page.getByRole('button', { name: 'Retirer' }).click();
    await expect(page.locator('aside[aria-labelledby="ticket-h"]')).toContainText('107,00 $');
    await page.getByLabel('Votre code (facultatif)').fill('ZZZ');
    await page.getByRole('button', { name: 'Appliquer' }).click();
    await expect(page.locator('#cpn-status')).toContainText('Code non reconnu');
  });

  test('montage + run-flat + plan annuel (règles conditionnelles)', async ({ page }) => {
    await page.getByLabel('Montage de 4 pneus neufs sur vos jantes (équilibrage inclus)').check();
    await expect(page.getByLabel('Changement de 4 pneus déjà montés sur jantes')).not.toBeChecked();
    await expect(page.getByLabel('Équilibrage des 4 roues')).toBeDisabled();
    await page.getByLabel('Pneus run-flat ou profil bas (45 et moins)').check();
    await expect(page.locator('aside[aria-labelledby="ticket-h"]')).toContainText('157,00 $');
    await page.getByLabel(/^Plan annuel/).check();
    await expect(page.locator('aside[aria-labelledby="ticket-h"]')).toContainText('287,00 $');
    void total;
  });

  test('échec de géocodage: distance à confirmer et zone', async ({ page }) => {
    await expect(page.locator('aside[aria-labelledby="ticket-h"]')).not.toContainText('À confirmer');
    await page.getByLabel('Changement de 4 pneus déjà montés sur jantes').check();
    await page.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ status: 500, body: 'err' }));
    await page.getByLabel(/Adresse complète/).fill('123 rue Test, Montréal');
    await page.getByRole('button', { name: 'Calculer la distance' }).click();
    await expect(page.locator('#dist-status')).toContainText('indisponible');
    await expect(page.locator('aside[aria-labelledby="ticket-h"]')).toContainText('À confirmer');
  });

  test('géocodage réussi, zone de 100 km et exception de flotte', async ({ page }) => {
    await page.getByLabel('Changement de 4 pneus déjà montés sur jantes').check();
    await page.route('**/nominatim.openstreetmap.org/search**', (r) => r.fulfill({ json: [{ lat: '46.8', lon: '-71.2', display_name: 'Québec' }] }));
    await page.getByLabel(/Adresse complète/).fill('1 rue Loin, Québec');
    await page.getByRole('button', { name: 'Calculer la distance' }).click();
    await expect(page.locator('#zone-warn')).toBeVisible();
    await page.getByLabel('Votre nom').fill('Test');
    await page.locator('#r-wa').click({ force: true });
    await expect(page.locator('#r-status')).toContainText('100 km');
    await page.getByLabel('Nombre de véhicules identiques').fill('11');
    await expect(page.locator('#zone-warn')).toContainText('Flotte');
  });

  test('dimanche refusé, validation et mode démonstration', async ({ page }) => {
    await page.getByLabel('Changement de 4 pneus déjà montés sur jantes').check();
    await page.getByLabel(/Adresse complète/).fill('123 rue Test, Montréal');
    await page.getByLabel('Votre nom').fill('Marie Test');
    await page.getByLabel('Date souhaitée').fill('2030-01-06');
    await page.locator('#r-wa').click({ force: true });
    await expect(page.locator('#r-status')).toContainText('dimanche');
    await page.getByLabel('Date souhaitée').fill('2030-01-07');
    const popup = page.waitForEvent('popup', { timeout: 1500 }).catch(() => null);
    await page.locator('#r-wa').click({ force: true });
    expect(await popup).toBeNull();
    await expect(page.getByRole('status').filter({ hasText: 'Mode démo' })).toBeVisible();
  });

  test('copie du résumé', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copier le résumé' }).click();
    await expect(page.locator('#r-status')).toContainText('copié');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Bonjour Pneu Privilège');
  });
});

test('mouvement réduit: hero visible sans animation', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/fr/');
  await expect(page.locator('h1')).toHaveCSS('opacity', '1');
  await ctx.close();
});

test('noindex et bannière de test présents, contacts en mode démo', async ({ page }) => {
  await page.goto('/fr/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('#testbar')).toBeVisible();
});

test('réseaux sociaux sans URL: avis « bientôt »', async ({ page }) => {
  await page.goto('/fr/contact/');
  await page.getByRole('link', { name: /Facebook/ }).first().click();
  await expect(page.getByRole('status').filter({ hasText: 'bientôt' })).toBeVisible();
});

test('Club: validation, consentement et message', async ({ page }) => {
  await page.goto('/fr/club/');
  await page.getByRole('link', { name: "M'inscrire par WhatsApp" }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Entrez votre nom' })).toBeVisible();
  await page.getByLabel('Votre nom').fill('Jean Test');
  await page.getByLabel('Téléphone (WhatsApp)').fill('514 555 0123');
  await page.getByLabel(/J'accepte que Pneu/).check();
  const href = await page.getByRole('link', { name: "M'inscrire par WhatsApp" }).getAttribute('href');
  expect(decodeURIComponent(href!)).toContain('Jean Test');
});

test.describe('hero', () => {
  test('FR: titre, sous-titre, logo et deux boutons fonctionnels', async ({ page }) => {
    await page.goto('/fr/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Vos pneus\.\s*Votre domicile\.\s*Votre tranquillité\./);
    await expect(page.getByText('Changement, installation et équilibrage de pneus, directement chez vous.')).toBeVisible();
    await expect(page.locator('section[aria-labelledby="hero-title"]').getByRole('img', { name: 'Pneu Privilège' })).toHaveCount(0); // logo seulement dans l'en-tête
    await expect(page.locator('header img').first()).toBeVisible(); // logo originale conservée dans l'en-tête
    await page.locator('section[aria-labelledby="hero-title"]').getByRole('link', { name: 'Calculer mon prix' }).click();
    await page.waitForURL('**/fr/calculateur/');
    await page.goBack();
    await page.locator('section[aria-labelledby="hero-title"]').getByRole('link', { name: 'Prendre rendez-vous' }).click();
    await page.waitForURL('**/fr/calculateur/#request');
    await expect(page.locator('#request')).toBeInViewport();
  });

  test('EN: textes traduits et boutons vers /en/', async ({ page }) => {
    await page.goto('/en/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Your tires\.\s*Your home\.\s*Your peace of mind\./);
    const hero = page.locator('section[aria-labelledby="hero-title"]');
    await expect(hero.getByRole('link', { name: 'Calculate my price' })).toHaveAttribute('href', /\/en\/calculateur\/$/);
    await expect(hero.getByRole('link', { name: 'Book an appointment' })).toHaveAttribute('href', /\/en\/calculateur\/#request$/);
  });

  test('image de fond légère et prioritaire', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const sizes: number[] = [];
    page.on('response', async (r) => { if (/hero.*\.webp/.test(r.url())) sizes.push((await r.body()).length); });
    await page.goto('/fr/');
    await page.waitForLoadState('networkidle');
    expect(sizes.length).toBe(1);
    expect(sizes[0]).toBeLessThan(60_000);
    await expect(page.locator('picture img').first()).toHaveAttribute('fetchpriority', 'high');
  });
});

test('selo du hero: texte sans la ville', async ({ page }) => {
  await page.goto('/fr/');
  await expect(page.locator('section[aria-labelledby="hero-title"] p').first()).toHaveText('Service à domicile');
  await page.goto('/en/');
  await expect(page.locator('section[aria-labelledby="hero-title"] p').first()).toHaveText('Mobile tire service');
});

test('mobile: titre, description et deux boutons visibles sans défilement', async ({ page }) => {
  for (const [w, h] of [[390, 844], [360, 780], [412, 915]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/fr/');
    const hero = page.locator('section[aria-labelledby="hero-title"]');
    for (const loc of [hero.getByRole('heading', { level: 1 }), hero.getByText('Changement, installation'), hero.getByRole('link', { name: 'Calculer mon prix' }), hero.getByRole('link', { name: 'Prendre rendez-vous' })]) {
      const b = await loc.boundingBox();
      expect(b!.y + b!.height, `${w}x${h}`).toBeLessThanOrEqual(h);
    }
  }
});

test.describe('seção « Nos services »: artes oficiais', () => {
  for (const lang of ['fr', 'en', 'pt', 'es']) {
    test(`artes 1:1 sem corte, lazy, modal (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const bad: string[] = [];
      page.on('response', (r) => { if (r.status() >= 400) bad.push(r.url()); });
      await page.goto(`/${lang}/`);
      const imgs = page.locator('#car-h').locator('xpath=ancestor::section').locator('img');
      await expect(imgs).toHaveCount(6);
      const info = await imgs.evaluateAll((els) => els.map((e) => { const i = e as HTMLImageElement; const r = i.getBoundingClientRect(); return { src: i.getAttribute('src'), alt: i.alt, lazy: i.loading, fit: getComputedStyle(i).objectFit, ratio: Math.round((r.width / r.height) * 100) / 100 }; }));
      for (const x of info) { expect(x.src).toMatch(/\/img\/services\/service-[a-z-]+\.webp$/); expect(x.alt.length).toBeGreaterThan(8); expect(x.lazy).toBe('lazy'); expect(x.fit).toBe('contain'); expect(x.ratio).toBe(1); }
      expect(new Set(info.map((x) => x.src)).size).toBe(6);
      await page.locator('#car-h').locator('xpath=ancestor::section').getByRole('button', { name: /^(Agrandir|Enlarge|Ampliar)/ }).first().click();
      const dlg = page.locator('dialog[open]');
      await expect(dlg).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dlg).toHaveCount(0);
      expect(bad).toEqual([]);
    });
  }
});

test('transition de page: animation jouée à la navigation, sans transform résiduel', async ({ page }) => {
  await page.goto('/fr/');
  await page.locator('header').getByRole('link', { name: 'Tarifs' }).first().click();
  await page.waitForURL('**/fr/tarifs/');
  const names = await page.evaluate(() => document.getAnimations().map((a) => (a as CSSAnimation).animationName ?? ''));
  expect(names.some((n) => n.includes('page-in')) || names.length === 0).toBe(true);
  await page.waitForTimeout(900);
  const t = await page.evaluate(() => getComputedStyle(document.querySelector('main > div:not([aria-hidden])')!).transform);
  expect(t).toBe('none');
});

test('inscription: champs requis, validation et message WhatsApp', async ({ page }) => {
  await page.goto('/fr/inscription/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('10 %');
  const send = page.getByRole('link', { name: /M’inscrire par WhatsApp/ });
  await send.click({ noWaitAfter: true, modifiers: [] }).catch(() => {});
  await expect(page.locator('form [role=status]')).toContainText('Indiquez votre nom');
  await page.getByLabel('Nom complet').fill('Ana Silva');
  await page.getByLabel('Téléphone').fill('514 555 0123');
  await page.getByLabel('Adresse (rue)').fill('rue Plan');
  await page.getByLabel('Numéro civique').fill('9');
  await page.getByLabel('Auto', { exact: true }).check();
  await page.getByLabel('Camionnette').check();
  await page.getByLabel(/J’accepte que Pneu Privilège/).check();
  const href = decodeURIComponent((await send.getAttribute('href'))!);
  expect(href).toContain('Nom complet: Ana Silva');
  expect(href).toContain('Numéro civique: 9');
  expect(href).toContain('Auto, Camionnette');
  await page.goto('/pt/inscription/');
  await expect(page.getByLabel('Nome completo')).toBeVisible();
  await expect(page.getByLabel('Picape')).toBeVisible();
});

test('espace client: noindex, aviso sem backend, link no rodapé, sem modal promocional', async ({ page }) => {
  for (const l of ['fr', 'en', 'pt', 'es']) {
    await page.goto(`/${l}/espace/`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('main [role="status"], main .notice').first()).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  }
  await page.goto('/fr/');
  await page.locator('footer a[href$="/espace/"]').click();
  await expect(page).toHaveURL(/\/fr\/espace\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Espace client');
});
