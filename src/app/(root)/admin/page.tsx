import type { Metadata } from 'next';
import { AdminClient } from '@/components/admin/AdminClient';

export const metadata: Metadata = { title: 'Panneau — Pneu Privilège', robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <main className="container" style={{ padding: '2rem 1rem' }}>
      <AdminClient />
    </main>
  );
}
