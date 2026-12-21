import type { Metadata } from 'next';
import { barlow, barlowCondensed } from '../fonts';
import '@/styles/globals.css';

export const metadata: Metadata = { title: 'Pneu Privilège', robots: { index: false, follow: false } };

export default function RootRedirectLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <body>{children}</body>
    </html>
  );
}
