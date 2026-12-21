'use client';
import { useState } from 'react';
import { money } from '@/lib/calculator/format';
import type { Locale } from '@/types';
import styles from './GarageSimulator.module.css';

interface Labels { title: string; km: string; min: string; hour: string; fuel: string; time: string; total: string; note: string }

/** Simulateur de coût d'un aller-retour au garage (indicatif). Essence: 0,15 $/km (commercial.json). */
export function GarageSimulator({ locale, labels, fuelCentsPerKm }: { locale: Locale; labels: Labels; fuelCentsPerKm: number }) {
  const [km, setKm] = useState('20');
  const [min, setMin] = useState('90');
  const [hour, setHour] = useState('25');
  const n = (v: string, max: number) => Math.min(max, Math.max(0, Number(v) || 0));
  const fuel = Math.round(n(km, 200) * fuelCentsPerKm);
  const time = Math.round((n(min, 600) / 60) * n(hour, 500) * 100);
  return (
    <form className={styles.form} onSubmit={(e) => e.preventDefault()} aria-labelledby="sim-h">
      <h3 id="sim-h">{labels.title}</h3>
      <div className={styles.grid}>
        <label className="f">{labels.km}<input type="number" min={0} max={200} inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} /></label>
        <label className="f">{labels.min}<input type="number" min={0} max={600} inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} /></label>
        <label className="f">{labels.hour}<input type="number" min={0} max={500} inputMode="numeric" value={hour} onChange={(e) => setHour(e.target.value)} /></label>
      </div>
      <p className={styles.res} role="status" aria-live="polite">
        {labels.fuel} ≈ <b>{money(fuel, locale)}</b> · {labels.time} ≈ <b>{money(time, locale)}</b> · {labels.total} ≈ <b>{money(fuel + time, locale)}</b>
      </p>
      <p className="fineprint">{labels.note}</p>
    </form>
  );
}
