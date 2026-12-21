'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/** Révèle une section au défilement (opacity + transform). Sans effet si mouvement réduit ou sans JS. */
export function Reveal({ children, as: Tag = 'div', className = '' }: { children: ReactNode; as?: 'div' | 'section' | 'ul'; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { el.classList.add('in'); return; }
    el.classList.add('reveal');
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9) { requestAnimationFrame(() => el.classList.add('in')); return; }
    const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }); }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as 'div';
  return <T ref={ref as React.RefObject<HTMLDivElement>} className={className}>{children}</T>;
}
