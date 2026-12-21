'use client';
import { useEffect, useRef, useState } from 'react';
import { TOAST_EVENT } from '@/lib/toast';
import styles from './Toast.module.css';

export function Toast() {
  const [msg, setMsg] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ message: string; ms: number }>).detail;
      setMsg(d.message);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setMsg(''), d.ms);
    };
    window.addEventListener(TOAST_EVENT, on);
    return () => { window.removeEventListener(TOAST_EVENT, on); clearTimeout(timer.current); };
  }, []);
  return <div className={styles.toast} role="status" aria-live="polite" data-visible={msg ? 'true' : 'false'}>{msg}</div>;
}
