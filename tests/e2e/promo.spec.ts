// Roda contra o build `npm run build:promo-test` (API simulada em https://promo.test, interceptada aqui).
import { expect, test, type Page } from '@playwright/test';

const API = 'https://promo.test/functions/v1/promo';
type Call = Record<string, unknown>;

async function mockApi(page: Page, handler: (b: Call) => { status?: number; body: unknown }) {
  const calls: Call[] = [];
  await page.route(API, async (route) => {
    const req = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const b = req.postDataJSON() as Call; calls.push(b);
    const r = handler(b);
    await route.fulfill({ status: r.status ?? 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(r.body) });
  });
  return calls;
}

test('modal: aparece após ~3 s, com logo, texto FR e botão', async ({ page }) => {
  await page.goto('/fr/');
  const dlg = page.getByRole('dialog');
  await expect(dlg).toBeHidden();
  await page.waitForTimeout(2300);
  await expect(dlg).toBeHidden();
  await expect(dlg).toBeVisible({ timeout: 2500 });
  await expect(dlg.getByRole('heading', { name: 'Bienvenue chez Pneu Privilège !' })).toBeVisible();
  await expect(dlg.getByText('Profitez de 10 % de rabais sur votre premier service à domicile.')).toBeVisible();
  await expect(dlg.getByText('Inscrivez-vous pour obtenir votre code promotionnel personnalisé.')).toBeVisible();
  await expect(dlg.getByRole('img', { name: 'Pneu Privilège' })).toBeVisible();
  await expect(dlg.getByRole('button', { name: 'Obtenir mon rabais' })).toBeFocused();
});

test('modal EN, fechar com Esc: não volta na visita nem por 7 dias', async ({ page }) => {
  await page.goto('/en/');
  const dlg = page.getByRole('dialog');
  await expect(dlg.getByRole('heading', { name: 'Welcome to Pneu Privilège!' })).toBeVisible({ timeout: 6000 });
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await page.goto('/en/tarifs/'); await page.waitForTimeout(3600);
  await expect(dlg).toBeHidden();
  await page.evaluate(() => sessionStorage.clear());
  await page.reload(); await page.waitForTimeout(3600);
  await expect(dlg).toBeHidden();                                   // localStorage: 7 dias
  await page.evaluate(() => localStorage.setItem('pp-promo-dismissed', String(Date.now() - 8 * 86_400_000)));
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(dlg).toBeVisible({ timeout: 6000 });                  // passou de 7 dias
});

test('modal: botão fechar e clique fora; não aparece para cliente identificado', async ({ page }) => {
  await page.goto('/fr/');
  const dlg = page.getByRole('dialog');
  await expect(dlg).toBeVisible({ timeout: 6000 });
  await dlg.getByRole('button', { name: 'Fermer' }).click();
  await expect(dlg).toBeHidden();
  await page.evaluate(() => { localStorage.removeItem('pp-promo-dismissed'); sessionStorage.clear(); localStorage.setItem('pp-registered', '1'); });
  await page.reload(); await page.waitForTimeout(3600);
  await expect(dlg).toBeHidden();
});

test('modal: cadastro com consentimento separado, política, validação e envio', async ({ page }) => {
  const calls = await mockApi(page, (b) => (b.action === 'signup' ? { body: { status: 'sent' } } : { body: {} }));
  await page.goto('/fr/');
  const dlg = page.getByRole('dialog');
  await expect(dlg).toBeVisible({ timeout: 6000 });
  await dlg.getByRole('button', { name: 'Obtenir mon rabais' }).click();
  await expect(dlg.getByLabel('Téléphone (facultatif)')).toBeVisible();
  const marketing = dlg.getByLabel(/Je veux recevoir les offres/);
  const privacy = dlg.getByLabel(/J’ai lu la/);
  await expect(marketing).not.toBeChecked(); await expect(privacy).not.toBeChecked();   // nunca pré-marcados
  await expect(dlg.getByRole('link', { name: 'politique de confidentialité' })).toHaveAttribute('href', /\/fr\/confidentialite\/$/);
  await dlg.getByLabel('Prénom', { exact: true }).fill('Marie'); await dlg.getByLabel('Nom', { exact: true }).fill('Tremblay');
  await dlg.getByLabel('Courriel', { exact: true }).fill('marie@example.com'); await dlg.getByLabel('Code postal', { exact: true }).fill('h1a1a1');
  await dlg.getByRole('button', { name: 'Recevoir mon code' }).click();                  // sem aceitar a política
  await expect(dlg.getByRole('alert')).toContainText('politique de confidentialité');
  expect(calls).toHaveLength(0);
  await privacy.check();                                                                  // consentimento comercial segue vazio
  await dlg.getByRole('button', { name: 'Recevoir mon code' }).click();
  await expect(dlg.getByRole('heading', { name: 'Vérifiez votre courriel' })).toBeVisible();
  expect(calls[0]).toMatchObject({ action: 'signup', locale: 'fr', firstName: 'Marie', postalCode: 'h1a1a1', privacyAccepted: true, marketingConsent: false, website: '' });
});

test('modal: erros do servidor (422 e 429) são mostrados', async ({ page }) => {
  let n = 0;
  await mockApi(page, () => (++n === 1 ? { status: 422, body: { error: 'invalid', fields: ['email'] } } : { status: 429, body: { error: 'rate_limited' } }));
  await page.goto('/en/');
  const dlg = page.getByRole('dialog');
  await expect(dlg).toBeVisible({ timeout: 6000 });
  await dlg.getByRole('button', { name: 'Get my discount' }).click();
  await dlg.getByLabel('First name').fill('A'); await dlg.getByLabel('Last name').fill('B'); await dlg.getByLabel('Email', { exact: true }).fill('a@b.ca'); await dlg.getByLabel('Postal code', { exact: true }).fill('H1A1A1');
  await dlg.getByLabel(/I have read the/).check();
  await dlg.getByRole('button', { name: 'Send me my code' }).click();
  await expect(dlg.getByRole('alert')).toContainText('highlighted fields');
  await expect(dlg.getByLabel('Email', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  await dlg.getByRole('button', { name: 'Send me my code' }).click();
  await expect(dlg.getByRole('alert')).toContainText('Too many attempts');
});

test('verificação: confirma e-mail, mostra o código único e marca o navegador como cadastrado', async ({ page }) => {
  const tok = 'a'.repeat(64);
  const calls = await mockApi(page, (b) => (b.token === tok ? { body: { status: 'ok', code: 'PP-0123456789', pct: 10, couponStatus: 'issued', referralCode: 'RF-ABCDEF12' } } : { body: { status: 'invalid' } }));
  await page.goto(`/fr/verifier/?token=${tok}`);
  await expect(page.getByText('PP-0123456789')).toBeVisible();
  await expect(page.getByText('RF-ABCDEF12')).toBeVisible();
  expect(calls[0]).toMatchObject({ action: 'verify', token: tok });
  expect(page.url()).not.toContain('token');                                              // token removido da URL
  expect(await page.evaluate(() => localStorage.getItem('pp-registered'))).toBe('1');
  await page.getByRole('link', { name: 'Utiliser mon code dans le calculateur' }).click();
  await page.waitForURL('**/fr/calculateur/?coupon=PP-0123456789');
  await page.goto(`/fr/verifier/?token=${'b'.repeat(64)}`);
  await expect(page.getByText('Ce lien est invalide')).toBeVisible();
  await page.waitForTimeout(3500);
  await expect(page.getByRole('dialog')).toBeHidden();                                    // modal suprimido nesta página
});

test('calculador: aplica automaticamente o código individual validado no servidor (sem acumular com regras existentes)', async ({ page }) => {
  await mockApi(page, (b) => (b.action === 'validate' && b.code === 'PP-0123456789' ? { body: { valid: true, kind: 'welcome', pct: 10, code: 'PP-0123456789' } } : { body: { valid: false } }));
  await page.addInitScript(() => localStorage.setItem('pp-registered', '1'));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ status: 500, body: 'x' }));
  await page.goto('/fr/calculateur/?coupon=PP-0123456789');
  await expect(page.locator('#cpn-status')).toContainText('PP-0123456789 validé');
  await page.getByLabel('Changement de 4 pneus déjà montés sur jantes').check();
  await expect(page.locator('aside[aria-labelledby="ticket-h"]')).toContainText('98,50 $');   // mesmo resultado do BIENVENUE10 (10 % só nos serviços)
  await page.getByRole('button', { name: 'Retirer' }).click();
  await page.getByLabel('Votre code (facultatif)').fill('PP-FFFFFFFFFF');
  await page.getByRole('button', { name: 'Appliquer' }).click();
  await expect(page.locator('#cpn-status')).toContainText('Code non reconnu');
  await expect(page.locator('aside[aria-labelledby="ticket-h"]')).toContainText('107,00 $');
});

test('desinscrição e política de privacidade', async ({ page }) => {
  const id = '12345678-1234-1234-1234-123456789abc';
  const calls = await mockApi(page, () => ({ body: { status: 'ok' } }));
  await page.goto(`/en/desabonnement/?c=${id}&t=${'c'.repeat(64)}`);
  await expect(page.getByText('You are unsubscribed')).toBeVisible();
  expect(calls[0]).toMatchObject({ action: 'unsubscribe', customer: id });
  await page.goto('/fr/confidentialite/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Politique de confidentialité');
  await expect(page.getByText('Commission d’accès à l’information')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('mobile: modal cabe na tela e não cria rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/fr/');
  const dlg = page.getByRole('dialog');
  await expect(dlg).toBeVisible({ timeout: 6000 });
  await dlg.getByRole('button', { name: 'Obtenir mon rabais' }).click();
  const b = await dlg.boundingBox();
  expect(b!.x).toBeGreaterThanOrEqual(0); expect(b!.x + b!.width).toBeLessThanOrEqual(360);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await dlg.getByLabel(/J’ai lu la/).scrollIntoViewIfNeeded();
  await expect(dlg.getByRole('button', { name: 'Recevoir mon code' })).toBeVisible();
});
