'use client';
import { useId, useMemo, useState } from 'react';
import { clean } from '@/lib/calculator/format';
import { showToast } from '@/lib/toast';
import type { Locale } from '@/types';
import styles from './ClubForm.module.css';

interface Labels { join: string; name: string; phone: string; veh: string; size: string; consent: string; reminders: string; fine: string; send: string; copy: string; demo: string; demoToast: string }
type Msg = Record<string, string>;

/** Prépare le message d'inscription WhatsApp. Aucune donnée n'est enregistrée par le site. */
export function ClubForm({ locale, labels, strings, whatsapp, demo }: { locale: Locale; labels: Labels; strings: Msg; whatsapp: string; demo: boolean }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [veh, setVeh] = useState('');
  const [size, setSize] = useState('');
  const [ok, setOk] = useState(false);
  const [rem, setRem] = useState(false);
  const [status, setStatus] = useState('');
  const id = useId();
  const valid = clean(name).length > 1 && clean(phone).replace(/\D/g, '').length >= 10 && ok;
  const message = useMemo(() => {
    const t = strings;
    const o = [t.h!, '', `${t.nm}: ${clean(name)}`, `${t.ph}: ${clean(phone)}`];
    if (clean(veh)) o.push(`${t.veh}: ${clean(veh)}`);
    if (clean(size)) o.push(`${t.sz}: ${clean(size)}`);
    o.push('', `${t.ok}: ${ok ? t.yes : t.no}`, `${t.rem}: ${rem ? t.yes : t.no}`);
    return o.join('\n');
  }, [strings, name, phone, veh, size, ok, rem]);
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;

  const guard = (e: React.MouseEvent) => {
    if (valid) { setStatus(''); return; }
    e.preventDefault();
    e.stopPropagation();
    setStatus(strings.bad!);
    const first = clean(name).length < 2 ? 'name' : clean(phone).replace(/\D/g, '').length < 10 ? 'phone' : 'ok';
    document.getElementById(`${id}-${first}`)?.focus();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setStatus(strings.okc!); } catch { setStatus(''); showToast(message.slice(0, 0) + (locale === 'fr' ? 'Copie impossible.' : 'Copy failed.'), 3000); }
  };
  const bad = (k: 'name' | 'phone' | 'ok') => status === strings.bad && ((k === 'name' && clean(name).length < 2) || (k === 'phone' && clean(phone).replace(/\D/g, '').length < 10) || (k === 'ok' && !ok));

  return (
    <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{labels.join}</h2>
      <div className="two">
        <label className="f" htmlFor={`${id}-name`}>{labels.name}
          <input id={`${id}-name`} type="text" maxLength={80} autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} aria-invalid={bad('name') || undefined} aria-describedby={`${id}-status`} />
        </label>
        <label className="f" htmlFor={`${id}-phone`}>{labels.phone}
          <input id={`${id}-phone`} type="tel" inputMode="tel" maxLength={20} autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={bad('phone') || undefined} aria-describedby={`${id}-status`} />
        </label>
      </div>
      <div className="two">
        <label className="f" htmlFor={`${id}-veh`}>{labels.veh}
          <input id={`${id}-veh`} type="text" maxLength={60} autoComplete="off" value={veh} onChange={(e) => setVeh(e.target.value)} />
        </label>
        <label className="f" htmlFor={`${id}-size`}>{labels.size}
          <input id={`${id}-size`} type="text" maxLength={20} autoComplete="off" placeholder="225/65 R17" value={size} onChange={(e) => setSize(e.target.value)} />
        </label>
      </div>
      <label className="chk" htmlFor={`${id}-ok`}>
        <input id={`${id}-ok`} type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} aria-invalid={bad('ok') || undefined} aria-describedby={`${id}-status`} />
        <span>{labels.consent}</span>
      </label>
      <label className="chk" htmlFor={`${id}-rem`}>
        <input id={`${id}-rem`} type="checkbox" checked={rem} onChange={(e) => setRem(e.target.checked)} />
        <span>{labels.reminders}</span>
      </label>
      <p className="fineprint">{labels.fine}</p>
      {demo && <p className={styles.demo}>{labels.demo}</p>}
      <p className="status" id={`${id}-status`} role="status" aria-live="polite">{status}</p>
      <div className={styles.btns}>
        <a className="btn fill" id={`${id}-wa`} href={href} target="_blank" rel="noopener noreferrer" onClick={guard}>{labels.send}</a>
        <button className="btn line" type="button" onClick={copy}>{labels.copy}</button>
      </div>
    </form>
  );
}
