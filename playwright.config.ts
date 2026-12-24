import { defineConfig } from '@playwright/test';

const port = 4173;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  fullyParallel: true,
  retries: 1, // o vídeo disputa CPU com outros testes em máquinas pequenas
  workers: 2, // le décodage vidéo en parallèle sature les petites machines de CI
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    // PW_CHROMIUM: caminho de um Chromium já instalado (útil em ambientes sem download dos navegadores)
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
    locale: 'fr-CA',
  },
  projects: [
    { name: 'site', testIgnore: /(promo|ga)\.spec/ },
    { name: 'ga', testMatch: /ga\.spec/, use: { baseURL: 'http://localhost:4175' } },
    { name: 'promo', testMatch: /promo\.spec/, use: { baseURL: 'http://localhost:4174' } },
  ],
  webServer: [
    { command: `node scripts/static-server.mjs ${port}`, port, reuseExistingServer: true },
    { command: 'node scripts/static-server.mjs 4175 "" out-ga', port: 4175, reuseExistingServer: true },
    { command: 'node scripts/static-server.mjs 4174 "" out-promo', port: 4174, reuseExistingServer: true },
  ],
});
