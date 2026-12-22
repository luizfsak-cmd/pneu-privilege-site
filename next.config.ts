import type { NextConfig } from 'next';

/**
 * Export estático (GitHub Pages). Em produção Pages, o build usa
 * NEXT_PUBLIC_BASE_PATH=/pneu-privilege-site (script `npm run build:pages`).
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const config: NextConfig = {
  output: 'export',
  // Build alternativo para testes E2E do modal (ver `npm run build:promo-test`)
  distDir: process.env.NEXT_DIST_DIR || undefined,
  trailingSlash: true,
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default config;
