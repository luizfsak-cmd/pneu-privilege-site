'use client';
import { useCallback, useRef, useState, useEffect } from 'react';
import { clean, inCanada, straightKm, ZONE_KM } from '@/lib/calculator';
import { currentPositionOnce, geocode, isPostal, reverseGeocode } from '@/lib/geocoding/nominatim';

export type DistStatusKey = 'dMan' | 'dOk' | 'dCalc' | 'dNeed' | 'dPost' | 'dNf' | 'dErr' | 'dStale' | 'dGpsDenied' | 'dGpsNA' | 'dGpsTO' | 'dGpsHttps';
export interface Loc { lat: number; lon: number; src: 'gps' | 'addr'; label: string }

/** Postal canadense: '' (vazio), null (inválido) ou 'H1V 3R2'. */
export function normalizePostal(raw: string): string | null {
  const p = clean(raw).toUpperCase();
  if (!p) return '';
  if (!isPostal(p)) return null;
  return p.replace(/[ -]/g, '').replace(/^(...)(...)$/, '$1 $2');
}

/** Estado e fluxos de endereço/distância (portado do legado): lookup por clique/validação, GPS de leitura única, confirmação. */
export function useDistance(focus: { addr: () => void; post: () => void }) {
  const [addr, setAddrS] = useState('');
  const [post, setPostS] = useState('');
  const [km, setKm] = useState(8);
  const [kmSrc, setKmSrc] = useState<'manual' | 'route'>('manual');
  const [pending, setPending] = useState(false);
  const [dstat, setDstat] = useState<{ key: DistStatusKey; km?: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loc, setLoc] = useState<Loc | null>(null);
  const [lastAddr, setLastAddr] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [sliderMax, setSliderMax] = useState(ZONE_KM);
  const ref = useRef({ addr: '', post: '', busy: false, lastAddr: '', loc: null as Loc | null });
  // « dernière valeur » lue par les gestionnaires d'événements (lookup), mise à jour après chaque rendu
  useEffect(() => { ref.current = { addr, post, busy, lastAddr, loc }; });

  const fullOf = (a: string, p: string) => { const np = normalizePostal(p); return clean(a) + (np ? ', ' + np : ''); };
  const fullAddress = fullOf(addr, post);

  const applyKm = useCallback((v: number) => {
    setKm(v); setKmSrc('route'); setPending(false); setSliderMax(Math.max(ZONE_KM, Math.ceil(v))); setDstat({ key: 'dOk', km: v });
  }, []);

  const lookup = useCallback(async () => {
    const r = ref.current;
    if (r.busy) return;
    if (clean(r.addr).length < 4) { setDstat({ key: 'dNeed' }); focus.addr(); return; }
    if (normalizePostal(r.post) === null) { setDstat({ key: 'dPost' }); focus.post(); return; }
    const full = fullOf(r.addr, r.post);
    setBusy(true); setDstat({ key: 'dCalc' }); setLastAddr(full); setLoc(null); setConfirmed(false);
    try {
      const p = await geocode(full);
      if (!p) { setPending(true); setDstat({ key: 'dNf' }); }
      else { setLoc({ lat: p.lat, lon: p.lon, src: 'addr', label: p.label }); applyKm(straightKm(p.lat, p.lon)); }
    } catch { setPending(true); setDstat({ key: 'dErr' }); }
    finally { setBusy(false); }
  }, [applyKm, focus]);

  const onAddrChange = (v: string) => {
    setAddrS(v);
    setConfirmed((c) => c && fullOf(v, ref.current.post) === ref.current.lastAddr);
    if (kmSrc === 'route') setDstat(fullOf(v, ref.current.post) !== ref.current.lastAddr ? { key: 'dStale' } : { key: 'dOk', km });
  };
  const onPostChange = (v: string) => {
    setPostS(v);
    setConfirmed((c) => c && fullOf(ref.current.addr, v) === ref.current.lastAddr);
    if (kmSrc === 'route') setDstat(fullOf(ref.current.addr, v) !== ref.current.lastAddr ? { key: 'dStale' } : { key: 'dOk', km });
  };
  /** Validação ao sair do campo (nunca por tecla digitada). */
  const onCommit = () => {
    const r = ref.current;
    if (clean(r.addr).length >= 4 && fullOf(r.addr, r.post) !== r.lastAddr) void lookup();
  };

  const onSlider = (v: number) => { setKm(v || 0); setKmSrc('manual'); setPending(false); setDstat({ key: 'dMan' }); };

  const useGps = useCallback(async () => {
    if (ref.current.busy) return;
    if (!window.isSecureContext || !navigator.geolocation) { setDstat({ key: window.isSecureContext === false ? 'dGpsHttps' : 'dGpsNA' }); focus.addr(); return; }
    setBusy(true); setDstat({ key: 'dCalc' });
    try {
      const { lat, lon } = await currentPositionOnce();
      if (!inCanada(lat, lon)) { setDstat({ key: 'dGpsNA' }); setBusy(false); focus.addr(); return; }
      const here: Loc = { lat, lon, src: 'gps', label: '' };
      setLoc(here); setConfirmed(false); setLastAddr('');
      try { applyKm(straightKm(lat, lon)); } catch { setPending(true); setDstat({ key: 'dErr' }); }
      setBusy(false);
      if (!clean(ref.current.addr)) {
        reverseGeocode(lat, lon).then((rv) => {
          if (rv && ref.current.loc?.src === 'gps' && !clean(ref.current.addr)) {
            setAddrS(rv.address);
            if (rv.postal && !clean(ref.current.post)) setPostS(rv.postal);
            setLoc((l) => (l ? { ...l, label: rv.label } : l));
            setLastAddr(fullOf(rv.address, rv.postal && !clean(ref.current.post) ? rv.postal : ref.current.post));
          }
        }).catch(() => undefined);
      }
    } catch (e) {
      const c = (e as { code?: number })?.code;
      setDstat({ key: c === 1 ? 'dGpsDenied' : c === 3 ? 'dGpsTO' : 'dGpsNA' });
      setBusy(false);
      if (c === 1 || c === 2 || c === 3) focus.addr();
    }
  }, [applyKm, focus]);

  const confirm = () => { if (!clean(addr)) { focus.addr(); return; } setConfirmed(true); setLastAddr(fullAddress); };
  const fix = () => { setConfirmed(false); focus.addr(); };

  return {
    addr, post, km, kmSrc, pending, dstat, busy, loc, lastAddr, confirmed, sliderMax, fullAddress,
    setAddr: onAddrChange, setPost: onPostChange, commit: onCommit, lookup, onSlider, useGps, confirm, fix,
    /** link do mapa somente se o endereço atual é o localizado (ou GPS) */
    mapLocation: loc && (loc.src === 'gps' || fullAddress === lastAddr) ? { src: loc.src, lat: loc.lat, lon: loc.lon } : null,
  };
}
