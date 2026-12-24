import { site } from '@/lib/content';

/** ID de medição do GA4 (identificador público, não é segredo). Pode ser substituído pela variável NEXT_PUBLIC_GA_MEASUREMENT_ID. */
const DEFAULT_ID = 'G-YX4QDLHJ7L';
const ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || DEFAULT_ID;
export const GA_ID = /^G-[A-Z0-9]{6,12}$/.test(ID) ? ID : '';
export const analyticsEnabled = !!GA_ID && process.env.NEXT_PUBLIC_ANALYTICS_OFF !== '1';
/** Domínios extras (separados por vírgula) para medição entre domínios durante a migração para o domínio definitivo. */
export const GA_LINKER_DOMAINS = (process.env.NEXT_PUBLIC_GA_LINKER_DOMAINS ?? '').split(',').map((d) => d.trim()).filter(Boolean);
/** « test » enquanto o site é uma demonstração: permite filtrar esse tráfego no GA4 (propriedade de usuário site_mode). */
export const SITE_MODE = site.testMode || site.demoMode ? 'test' : 'live';
