import { expect, test, type Page } from '@playwright/test';

// Build de teste com ID fictício G-TEST123456 (npm run build:ga-test). O Google nunca é contatado: o script é interceptado.
async function stubGtm(page: Page) {
  const hits: string[] = [];
  await page.route('https://www.googletagmanager.com/**', (r) => { hits.push(r.request().url()); return r.fulfill({ contentType: 'text/javascript', body: '/* stub */' }); });
  await page.route('https://*.google-analytics.com/**', (r) => { hits.push(r.request().url()); return r.fulfill({ status: 204, body: '' }); });
  return hits;
}
const layer = (page: Page) => page.evaluate(() => JSON.stringify(window.dataLayer ?? []));
const events = (page: Page, name: string) => page.evaluate((n) => (window.dataLayer ?? []).filter((e) => Array.isArray(e) && e[0] === 'event' && e[1] === n).length, name);

test('banner: nada carrega antes da escolha; as três ações têm o mesmo peso; página não vaza nada', async ({ page }) => {
  const hits = await stubGtm(page);
  await page.goto('/fr/');
  const dlg = page.getByRole('dialog', { name: 'Mesure d’audience' });
  await expect(dlg).toBeVisible();
  const boxes = await Promise.all(['Accepter', 'Refuser', 'Personnaliser'].map((n) => dlg.getByRole('button', { name: n }).boundingBox()));
  for (const b of boxes) { expect(Math.abs(b!.height - boxes[0]!.height)).toBeLessThan(2); expect(b!.height).toBeGreaterThanOrEqual(44); }
  await page.waitForTimeout(600);
  expect(hits).toHaveLength(0);
  expect(await page.evaluate(() => window.__ppGaReady ?? false)).toBe(false);
  expect(await page.evaluate(() => (window.dataLayer ?? []).length)).toBe(0);
  expect(await page.evaluate(() => document.cookie)).not.toContain('_ga');
});

test('banner nas 4 línguas', async ({ page }) => {
  for (const [l, accept, title] of [['fr', 'Accepter', 'Mesure d’audience'], ['en', 'Accept', 'Audience measurement'], ['pt', 'Aceitar', 'Medição de audiência'], ['es', 'Aceptar', 'Medición de audiencia']]) {
    await page.goto(`/${l}/`);
    const dlg = page.getByRole('dialog', { name: title });
    await expect(dlg.getByRole('button', { name: accept })).toBeVisible();
  }
});

test('recusar: nenhum script do Google, escolha lembrada e reabertura pelo rodapé', async ({ page }) => {
  const hits = await stubGtm(page);
  await page.goto('/fr/');
  await page.getByRole('button', { name: 'Refuser' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Calculer mon prix' }).first().click();
  await page.waitForTimeout(500);
  expect(hits).toHaveLength(0);
  await page.reload();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('footer').getByRole('button', { name: 'Mesure d’audience' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('personalizar: sem marcar nada equivale a recusar; marcando, ativa só a medição', async ({ page }) => {
  const hits = await stubGtm(page);
  await page.goto('/fr/');
  await page.getByRole('button', { name: 'Personnaliser' }).click();
  await expect(page.getByRole('checkbox', { name: /Mesure d’audience/ })).not.toBeChecked();
  await page.getByRole('button', { name: 'Enregistrer mes choix' }).click();
  await page.waitForTimeout(400);
  expect(hits).toHaveLength(0);
  await page.locator('footer').getByRole('button', { name: 'Mesure d’audience' }).click();
  await page.getByRole('button', { name: 'Personnaliser' }).click();
  await page.getByRole('checkbox', { name: /Mesure d’audience/ }).check();
  await page.getByRole('button', { name: 'Enregistrer mes choix' }).click();
  await expect.poll(() => hits.length).toBeGreaterThan(0);
});

test('aceitar: GA4 sem sinais de publicidade, 1 page_view por página, eventos sem dados pessoais nem query string', async ({ page }) => {
  const hits = await stubGtm(page);
  await page.goto('/fr/calculateur/?coupon=PP-ABC123&email=a@b.com');
  await page.getByRole('button', { name: 'Accepter' }).click();
  await expect.poll(() => hits.some((h) => h.includes('id=G-TEST123456'))).toBe(true);
  await page.waitForTimeout(300);
  expect(await events(page, 'page_view')).toBe(1);                     // sem duplicidade
  await page.getByRole('link', { name: /Calculer mon prix/ }).first().click();
  await expect(page).toHaveURL(/calculateur/);
  await page.waitForTimeout(300);
  const dl = await layer(page);
  expect(dl).toContain('"anonymize_ip":true');
  expect(dl).toContain('"allow_google_signals":false');
  expect(dl).toContain('"allow_ad_personalization_signals":false');
  expect(dl).toContain('"site_language":"fr"');
  expect(dl).toContain('"site_mode":"test"');
  expect(await events(page, 'calculate_click')).toBe(1);
  expect(await events(page, 'page_view')).toBe(1);                     // navegação para a mesma página não duplica
  expect(dl).not.toMatch(/PP-ABC123|a@b\.com|coupon=|email=|\?/);
  expect(dl).not.toMatch(/\d{3}[\s.-]?\d{3}[\s.-]?\d{4}/);
});

test('eventos: Prendre rendez-vous, serviço selecionado, orçamento concluído, contato e idioma', async ({ page }) => {
  await stubGtm(page);
  await page.goto('/fr/');
  await page.getByRole('button', { name: 'Accepter' }).click();
  await expect.poll(() => page.evaluate(() => window.__ppGaReady)).toBe(true);
  await page.getByRole('link', { name: 'Prendre rendez-vous' }).first().click();
  await expect(page).toHaveURL(/calculateur/);
  expect(await events(page, 'booking_cta_click')).toBe(1);
  await page.goto('/fr/?service=1');   // novo carregamento: o consentimento está guardado
  await page.goto('/fr/');
  await page.locator('a[href*="/calculateur/?service=swap"]').first().click({ force: true });
  await expect(page).toHaveURL(/service=swap/);
  await expect.poll(() => events(page, 'select_item')).toBe(1);
  // orçamento concluído: endereço + nome válidos com um serviço pré-selecionado
  await page.getByLabel(/Adresse complète/).fill('123 rue Test, Montréal');
  await page.getByLabel('Votre nom').fill('Marie Test');
  await expect.poll(() => events(page, 'quote_calculated'), { timeout: 8000 }).toBeGreaterThanOrEqual(1);
  const q = await page.evaluate(() => JSON.stringify((window.dataLayer ?? []).filter((e) => Array.isArray(e) && e[1] === 'quote_calculated')));
  expect(q).toContain('"currency":"CAD"'); expect(q).toContain('"services"');
  expect(q).not.toMatch(/Marie|rue Test/);
  await page.getByLabel('Date souhaitée').fill('2030-01-07');
  await page.route('https://wa.me/**', (r) => r.fulfill({ status: 200, body: '' }));
  await page.locator('#r-wa').click({ force: true });
  await expect.poll(() => events(page, 'generate_lead')).toBe(1);
  expect(await events(page, 'contact_click')).toBe(0);                  // o envio do pedido não é contado também como clique de contato
  await page.locator('#r-copy').click();
  expect(await events(page, 'generate_lead')).toBe(1);                  // copiar o resumo não é solicitação
  // idioma
  await page.locator('header').getByRole('button', { name: /Langue/ }).first().click();
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\//);
  await expect.poll(() => events(page, 'language_select')).toBe(1);
});

test('revogar apaga os cookies do GA e para os eventos', async ({ page, context }) => {
  await stubGtm(page);
  await page.goto('/en/');
  await page.getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => page.evaluate(() => window.__ppGaReady)).toBe(true);
  await context.addCookies([{ name: '_ga', value: 'GA1.1.1.1', url: 'http://localhost:4175' }, { name: '_ga_TEST123456', value: 'x', url: 'http://localhost:4175' }]);
  await page.locator('footer').getByRole('button', { name: 'Audience measurement' }).click();
  await page.getByRole('button', { name: 'Decline' }).click();
  await expect.poll(async () => (await context.cookies()).filter((c) => c.name.startsWith('_ga')).length).toBe(0);
  await page.getByRole('link', { name: /Calculate my price/ }).first().click();
  await page.waitForTimeout(300);
  expect(await events(page, 'calculate_click')).toBe(0);
});

test.describe('mobile', () => {
  test.use({ viewport: { width: 375, height: 667 } });
  test('banner cabe na tela, sem rolagem horizontal, e as 3 ações são tocáveis', async ({ page }) => {
    const hits = await stubGtm(page);
    await page.goto('/pt/');
    const dlg = page.getByRole('dialog', { name: 'Medição de audiência' });
    await expect(dlg).toBeVisible();
    const box = (await dlg.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(375); expect(box.y + box.height).toBeLessThanOrEqual(667);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    for (const n of ['Aceitar', 'Recusar', 'Personalizar']) expect((await dlg.getByRole('button', { name: n }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(hits).toHaveLength(0);
    await dlg.getByRole('button', { name: 'Aceitar' }).click();
    await expect.poll(() => hits.length).toBeGreaterThan(0);
    expect(await events(page, 'page_view')).toBe(1);
  });
});
