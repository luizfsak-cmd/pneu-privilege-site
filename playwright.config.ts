import { defineConfig } from '@playwright/test';

const port = 4173;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  fullyParallel: true,
  workers: 2, // le décodage vidéo en parallèle sature les petites machines de CI
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    // PW_CHROMIUM: caminho de um Chromium já instalado (útil em ambientes sem download dos navegadores)
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
    locale: 'fr-CA',
  },
  webServer: { command: `node scripts/static-server.mjs ${port}`, port, reuseExistingServer: true },
});
