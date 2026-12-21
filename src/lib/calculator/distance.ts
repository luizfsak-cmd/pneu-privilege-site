import { commercial } from '@/lib/content/core';

/** Distância em linha reta (haversine) até o cliente, majorada pelas curvas, arredondada a 0,1 km. Lança 'far' se > 1000 km. */
export function straightKm(lat: number, lon: number): number {
  const { origin, curveFactor } = commercial.travel;
  const R = 6371.0088;
  const rad = Math.PI / 180;
  const dLat = (lat - origin.lat) * rad;
  const dLon = (lon - origin.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(origin.lat * rad) * Math.cos(lat * rad) * Math.sin(dLon / 2) ** 2;
  const d = 2 * R * Math.asin(Math.min(1, Math.sqrt(h))) * curveFactor;
  if (!Number.isFinite(d) || d > 1000) throw new Error('far');
  return Math.round(d * 10) / 10;
}

export const inCanada = (lat: number, lon: number) =>
  Number.isFinite(lat) && Number.isFinite(lon) && lat > 41 && lat < 84 && lon > -142 && lon < -52;
