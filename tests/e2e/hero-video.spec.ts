import { expect, test } from '@playwright/test';

const watch = (page: import('@playwright/test').Page) => {
  const bad: string[] = [];
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  page.on('console', (m) => { if (m.type() === 'error') bad.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => bad.push(`pageerror: ${e.message}`));
  return bad;
};

test('vidéo de fond: lecture réelle, boucle, cover, sans 404 ni erreur console (bureau)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const bad = watch(page);
  await page.goto('/fr/');
  const v = page.locator('section[aria-labelledby="hero-title"] video');
  await expect(v).toHaveAttribute('src', /video\/hero-720\.mp4$/);
  await expect.poll(() => v.evaluate((el: HTMLVideoElement) => el.currentTime), { timeout: 25_000 }).toBeGreaterThan(0.5);
  await expect.poll(() => v.evaluate((el: HTMLVideoElement) => getComputedStyle(el).opacity)).toBe('1'); // fin du fondu d'entrée
  expect(await v.evaluate((el: HTMLVideoElement) => [el.paused, el.muted, el.loop, el.error?.code ?? null, getComputedStyle(el).objectFit, getComputedStyle(el).opacity])).toEqual([false, true, true, null, 'cover', '1']);
  const box = await v.boundingBox();
  const hero = await page.locator('section[aria-labelledby="hero-title"]').boundingBox();
  expect(Math.abs(box!.width - hero!.width)).toBeLessThanOrEqual(4); // 3 px = bordure basse du hero
  expect(Math.abs(box!.height - hero!.height)).toBeLessThanOrEqual(4); // 3 px = bordure basse du hero
  expect(bad).toEqual([]);
});

test('vidéo: petit fichier sur mobile, lecture et bouton pause', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const bad = watch(page);
  await page.goto('/en/');
  const v = page.locator('section[aria-labelledby="hero-title"] video');
  await expect(v).toHaveAttribute('src', /video\/hero-480\.mp4$/);
  await expect.poll(() => v.evaluate((el: HTMLVideoElement) => el.currentTime), { timeout: 25_000 }).toBeGreaterThan(0.5);
  const btn = page.getByRole('button', { name: 'Pause background video' });
  await btn.click();
  await expect.poll(() => v.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
  await page.getByRole('button', { name: 'Play background video' }).click();
  await expect.poll(() => v.evaluate((el: HTMLVideoElement) => el.paused)).toBe(false);
  expect(bad).toEqual([]);
});

test('mouvement réduit: pas de vidéo chargée, image statique seulement', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const reqs: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith('.mp4')) reqs.push(r.url()); });
  await page.goto('http://localhost:4173/fr/');
  await page.waitForTimeout(1500);
  expect(reqs).toEqual([]);
  await expect(page.locator('section[aria-labelledby="hero-title"] video')).not.toHaveAttribute('src', /.+/);
  await expect(page.locator('section[aria-labelledby="hero-title"] picture img')).toBeVisible();
  await ctx.close();
});
