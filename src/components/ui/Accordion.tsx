'use client';
import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import { RichText } from './RichText';
import styles from './Accordion.module.css';

export interface AccordionItem { id: string; q: string; a: string }

/** Accordion acessível: botões com aria-expanded/aria-controls, painéis em region, teclado nativo (Tab, Enter, Espaço). */
export function Accordion({ items, defaultOpen }: { items: AccordionItem[]; defaultOpen?: string }) {
  const [open, setOpen] = useState<string | null>(defaultOpen ?? null);
  const base = useId();
  return (
    <div className={styles.list}>
      {items.map((it) => {
        const isOpen = open === it.id;
        const pid = `${base}-${it.id}-p`;
        const bid = `${base}-${it.id}-b`;
        return (
          <div key={it.id} className={styles.item} data-open={isOpen} id={`faq-${it.id}`}>
            <h3 className={styles.h}>
              <button type="button" id={bid} className={styles.btn} aria-expanded={isOpen} aria-controls={pid} onClick={() => setOpen(isOpen ? null : it.id)}>
                <span>{it.q}</span>
                <ChevronDown aria-hidden="true" size={22} className={styles.chev} />
              </button>
            </h3>
            <div id={pid} role="region" aria-labelledby={bid} className={styles.panel} data-open={isOpen}>
              <div className={styles.inner}><p><RichText html={it.a} /></p></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
