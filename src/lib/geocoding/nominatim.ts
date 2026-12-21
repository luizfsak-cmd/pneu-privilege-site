import { inCanada } from '@/lib/calculator/distance';

/**
 * Geocodificação via OpenStreetMap Nominatim, feita diretamente pelo navegador, apenas quando o usuário
 * valida o endereço (sair do campo, Enter ou botão). Nunca por tecla digitada (política de uso do Nominatim).
 * Nada é registrado por este site; há apenas cache em memória durante a visita.
 */
const cache = new Map<string, GeoResult>();
export interface GeoResult { lat: number; lon: number; label: string }

async function getJSON(url: string, timeoutMs = 12000): Promise<unknown> {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`http ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(to);
  }
}

export async function geocode(q: string): Promise<GeoResult | null> {
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit) return hit;
  const a = (await getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ca&viewbox=-74.3,45.9,-73.1,45.2&q=${encodeURIComponent(q)}`)) as { lat: string; lon: string; display_name?: string }[];
  if (!Array.isArray(a) || !a.length) return null;
  const lat = parseFloat(a[0]!.lat);
  const lon = parseFloat(a[0]!.lon);
  if (!inCanada(lat, lon)) return null;
  const res = { lat, lon, label: String(a[0]!.display_name ?? '').slice(0, 200) };
  cache.set(key, res);
  return res;
}

const POSTAL = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
export const isPostal = (s: string) => POSTAL.test(s);

/** Endereço aproximado a partir das coordenadas (somente após clique em «Utiliser ma position actuelle»). */
export async function reverseGeocode(lat: number, lon: number): Promise<{ address: string; postal: string; label: string } | null> {
  const a = (await getJSON(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=${lat}&lon=${lon}`)) as { display_name?: string; address?: { postcode?: string } } | null;
  if (!a?.display_name) return null;
  const pc = String(a.address?.postcode ?? '').trim();
  const address = String(a.display_name).replace(/,?\s*[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d\s*,?/, ', ').replace(/,\s*Canada\s*$/, '').slice(0, 160);
  return { address, postal: POSTAL.test(pc) ? pc.toUpperCase() : '', label: String(a.display_name).slice(0, 200) };
}

/** Leitura única (getCurrentPosition, nunca watchPosition), sem armazenamento. */
export function currentPositionOnce(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => reject(e),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
    );
  });
}
