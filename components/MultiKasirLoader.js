'use client';
import { useEffect } from 'react';

/* Urutan penting: konfigurasi dan storage dulu, lalu logika, terakhir boot. */
export const MK_MODULES = ['00-config', '01-storage', '10-core', '20-views', '30-actions', '40-forms', '99-boot'];

function load(name) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `/multikasir/${name}.js?v=1`;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Gagal memuat modul ' + name));
    document.body.appendChild(s);
  });
}

export default function MultiKasirLoader() {
  useEffect(() => {
    if (window.__mkBooted) return; // cegah dobel-boot (StrictMode / HMR)
    window.__mkBooted = true;
    (async () => {
      try {
        for (const m of MK_MODULES) await load(m);
      } catch (e) {
        window.__mkBooted = false;
        const v = document.getElementById('v');
        if (v) v.textContent = e.message + '. Muat ulang halaman.';
      }
    })();
  }, []);
  return null;
}
