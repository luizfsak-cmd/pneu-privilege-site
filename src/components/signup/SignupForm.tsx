'use client';
import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import { clean } from '@/lib/calculator/format';
import { localizedPath } from '@/lib/i18n/paths';
import { showToast } from '@/lib/toast';
import type { Locale } from '@/types';
import styles from '@/components/club/ClubForm.module.css';

type Kind = 'car' | 'suv' | 'truck';
interface Labels { form: string; name: string; phone: string; street: string; number: string; vehicles: string; vCar: string; vSuv: string; vTruck: string; consent: string; consentLink: string; fine: string; send: string; copy: string; bad: string; copied: string; demo: string; msgH: string; msgConsent: string; yes: string }

/** Prépare le message d'inscription (nouveau client, 10 %) pour WhatsApp. Aucune donnée n'est enregistrée par le site. */
export function SignupForm({ locale, labels, whatsapp, demo }: { locale: Locale; labels: Labels; whatsapp: string; demo: boolean }) {
  const id = useId();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [num, setNum] = useState('');
  const [veh, setVeh] = useState<Record<Kind, boolean>>({ car: false, suv: false, truck: false });
  const [ok, setOk] = useState(false);
  const [status, setStatus] = useState('');
  const kinds: [Kind, string][] = [['car', labels.vCar], ['suv', labels.vSuv], ['truck', labels.vTruck]];
  const chosen = kinds.filter(([k]) => veh[k]).map(([, l]) => l);
  const checks = { name: clean(name).length > 1, phone: clean(phone).replace(/\D/g, '').length >= 10, street: clean(street).length > 2, num: clean(num).length > 0, veh: chosen.length > 0, ok };
  const valid = Object.values(checks).every(Boolean);
  const message = useMemo(() => [labels.msgH, '', `${labels.name}: ${clean(name)}`, `${labels.phone}: ${clean(phone)}`, `${labels.street}: ${clean(street)}`, `${labels.number}: ${clean(num)}`, `${labels.vehicles}: ${chosen.join(', ')}`, '', `${labels.msgConsent}: ${ok ? labels.yes : '-'}`].join('\n'), [labels, name, phone, street, num, chosen, ok]);
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;
  const showErr = status === labels.bad;
  const inv = (k: keyof typeof checks) => (showErr && !checks[k] ? true : undefined);

  const guard = (e: React.MouseEvent) => {
    if (valid) { setStatus(''); return; }
    e.preventDefault(); e.stopPropagation();
    setStatus(labels.bad);
    const first = (['name', 'phone', 'street', 'num', 'veh', 'ok'] as const).find((k) => !checks[k]);
    document.getElementById(`${id}-${first === 'veh' ? 'car' : first}`)?.focus();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setStatus(labels.copied); } catch { setStatus(''); showToast(message.slice(0, 0) + labels.copied, 3000); }
  };

  return (
    <form className={styles.form} onSubmit={(e) => e.preventDefault()} noValidate aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{labels.form}</h2>
      <div className="two">
        <label className="f" htmlFor={`${id}-name`}>{labels.name}
          <input id={`${id}-name`} type="text" maxLength={80} autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} aria-invalid={inv('name')} aria-describedby={`${id}-status`} />
        </label>
        <label className="f" htmlFor={`${id}-phone`}>{labels.phone}
          <input id={`${id}-phone`} type="tel" inputMode="tel" maxLength={20} autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={inv('phone')} aria-describedby={`${id}-status`} />
        </label>
      </div>
      <div className="two">
        <label className="f" htmlFor={`${id}-street`}>{labels.street}
          <input id={`${id}-street`} type="text" maxLength={80} autoComplete="address-line1" required value={street} onChange={(e) => setStreet(e.target.value)} aria-invalid={inv('street')} aria-describedby={`${id}-status`} />
        </label>
        <label className="f" htmlFor={`${id}-num`}>{labels.number}
          <input id={`${id}-num`} type="text" inputMode="numeric" maxLength={12} autoComplete="off" required value={num} onChange={(e) => setNum(e.target.value)} aria-invalid={inv('num')} aria-describedby={`${id}-status`} />
        </label>
      </div>
      <fieldset className="f" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ padding: 0, marginBottom: '0.4rem' }}>{labels.vehicles}</legend>
        {kinds.map(([k, l]) => (
          <label key={k} className="chk" htmlFor={`${id}-${k}`} style={{ alignItems: 'center', fontWeight: 500 }}>
            <input id={`${id}-${k}`} type="checkbox" checked={veh[k]} onChange={(e) => setVeh({ ...veh, [k]: e.target.checked })} aria-invalid={k === 'car' ? inv('veh') : undefined} aria-describedby={`${id}-status`} />
            <span>{l}</span>
          </label>
        ))}
      </fieldset>
      <label className="chk" htmlFor={`${id}-ok`}>
        <input id={`${id}-ok`} type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} aria-invalid={inv('ok')} aria-describedby={`${id}-status`} />
        <span>{labels.consent} <Link href={localizedPath(locale, '/confidentialite')} target="_blank">{labels.consentLink}</Link>.</span>
      </label>
      <p className="fineprint">{labels.fine}</p>
      {demo && <p className={styles.demo}>{labels.demo}</p>}
      <p className="status" id={`${id}-status`} role="status" aria-live="polite">{status}</p>
      <div className={styles.btns}>
        <a className="btn fill" href={href} target="_blank" rel="noopener noreferrer" onClick={guard}>{labels.send}</a>
        <button className="btn line" type="button" onClick={copy}>{labels.copy}</button>
      </div>
    </form>
  );
}
