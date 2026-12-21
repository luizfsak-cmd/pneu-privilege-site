'use client';
import { createContext, useContext } from 'react';
import type { Locale } from '@/types';

const Ctx = createContext<Locale>('fr');
export const LocaleProvider = Ctx.Provider;
export const useLocale = () => useContext(Ctx);
