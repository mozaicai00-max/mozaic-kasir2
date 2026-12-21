'use client';
import { useEffect } from 'react';

/* Urutan penting: konfigurasi & infrastruktur dulu, lalu modul fitur, terakhir boot. */
export const MODULES = [
  '00-config', '01-storage', '02-api', '03-auth',
  '10-core', '20-dashboard', '30-transaksi', '35-scan', '40-struk',
  '50-produk', '60-stok', '70-riwayat', '80-pelanggan', '90-laporan',
  '95-pengeluaran', '96-pengaturan', '99-boot'
];

function load(name) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `/kasir/${name}.js?v=1`;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Gagal memuat modul ' + name));
    document.body.appendChild(s);
  });
}

export default function KasirLoader() {
  useEffect(() => {
    if (window.__kasirBooted) return; // cegah dobel-boot (StrictMode / HMR)
    window.__kasirBooted = true;
    (async () => {
      try {
        for (const m of MODULES) await load(m);
      } catch (e) {
        window.__kasirBooted = false;
        const v = document.getElementById('v');
        if (v) v.textContent = e.message + '. Muat ulang halaman.';
      }
    })();
  }, []);
  return null;
}
