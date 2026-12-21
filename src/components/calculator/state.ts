import { MAX_VEHICLES, newVehicle, normalize, totalVehicles } from '@/lib/calculator';
import type { Vehicle } from '@/lib/calculator';

export interface VState { vehicles: Vehicle[]; nextId: number }
export type VAction =
  | { t: 'add' }
  | { t: 'remove'; id: number }
  | { t: 'set'; id: number; patch: Partial<Vehicle> }
  | { t: 'preselect'; service: 'swap' | 'mount' | 'repair' | 'plan' };

export const initialVState = (): VState => ({ vehicles: [newVehicle(1)], nextId: 2 });

/** Aplica uma mudança respeitando as regras de exclusão entre serviços (como no legado). */
export function applyPatch(v: Vehicle, patch: Partial<Vehicle>): Vehicle {
  const n = { ...v, ...patch };
  if (patch.swap) n.mount = false;
  if (patch.mount) n.swap = false;
  if (patch.sys) { n.tp = ''; n.valve = false; }
  return normalize(n);
}

export function vehicleReducer(s: VState, a: VAction): VState {
  switch (a.t) {
    case 'add':
      if (totalVehicles(s.vehicles) >= MAX_VEHICLES) return s;
      return { vehicles: [...s.vehicles, newVehicle(s.nextId)], nextId: s.nextId + 1 };
    case 'remove':
      return s.vehicles.length > 1 ? { ...s, vehicles: s.vehicles.filter((v) => v.id !== a.id) } : s;
    case 'set': {
      const others = totalVehicles(s.vehicles.filter((v) => v.id !== a.id));
      return {
        ...s,
        vehicles: s.vehicles.map((v) => {
          if (v.id !== a.id) return v;
          const n = applyPatch(v, a.patch);
          // quantidade total limitada a MAX_VEHICLES
          n.qty = Math.max(1, Math.min(n.qty, MAX_VEHICLES - others));
          return n;
        }),
      };
    }
    case 'preselect': {
      const first = s.vehicles[0]!;
      const patch: Partial<Vehicle> =
        a.service === 'mount' ? { mount: true } :
        a.service === 'repair' ? { swap: false, mount: false, plug: true } :
        a.service === 'plan' ? { swap: true, plan: true } : { swap: true };
      return { ...s, vehicles: [applyPatch(first, patch), ...s.vehicles.slice(1)] };
    }
  }
}
