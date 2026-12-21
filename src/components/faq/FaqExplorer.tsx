'use client';
import { useEffect, useMemo, useState } from 'react';
import { Accordion, type AccordionItem } from '../ui/Accordion';
import styles from './FaqExplorer.module.css';

export interface FaqGroupData { id: string; title: string; items: AccordionItem[] }
interface Labels { search: string; noResult: string; count: string }

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plain = (s: string) => s.replace(/<[^>]+>/g, '');

/** FAQ avec recherche simple (24 questions justifient un filtre) et liens directs #id. */
export function FaqExplorer({ groups, labels }: { groups: FaqGroupData[]; labels: Labels }) {
  const [q, setQ] = useState('');
  const [hashOpen, setHashOpen] = useState<string | null>(null);
  useEffect(() => {
    const h = decodeURIComponent(window.location.hash.replace(/^#(faq-)?/, ''));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hash lu au montage (export statique)
    if (h) setHashOpen(h);
  }, []);
  const filtered = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return groups;
    return groups.map((g) => ({ ...g, items: g.items.filter((i) => norm(i.q + ' ' + plain(i.a)).includes(n)) })).filter((g) => g.items.length);
  }, [groups, q]);
  const total = filtered.reduce((a, g) => a + g.items.length, 0);
  return (
    <div>
      <label className={`f ${styles.search}`}>
        {labels.search}
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      </label>
      <p className={styles.count} role="status" aria-live="polite">{total ? labels.count.replace('{n}', String(total)) : labels.noResult}</p>
      {filtered.map((g) => (
        <section key={g.id} className={styles.group} aria-labelledby={`g-${g.id}`}>
          <h2 id={`g-${g.id}`} className="rib">{g.title}</h2>
          <Accordion items={g.items} defaultOpen={g.items.find((i) => i.id === hashOpen)?.id} />
        </section>
      ))}
    </div>
  );
}
