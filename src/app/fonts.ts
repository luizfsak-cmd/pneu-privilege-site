import localFont from 'next/font/local';

/** Polices auto-hébergées (Barlow / Barlow Condensed, licence OFL): aucune requête vers un CDN tiers. */
export const barlow = localFont({
  variable: '--font-barlow',
  display: 'swap',
  src: [
    { path: './fonts/barlow-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/barlow-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/barlow-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/barlow-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
});

export const barlowCondensed = localFont({
  variable: '--font-condensed',
  display: 'swap',
  src: [
    { path: './fonts/barlow-condensed-latin-600-italic.woff2', weight: '600', style: 'italic' },
    { path: './fonts/barlow-condensed-latin-800-italic.woff2', weight: '800', style: 'italic' },
  ],
});
