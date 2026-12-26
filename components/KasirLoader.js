'use client';
import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { authConfigured } from '@/lib/auth-config';

/* Urutan penting: konfigurasi & infrastruktur dulu, lalu modul fitur, terakhir boot. */
export const MODULES = [
  '00-config', '01-storage', '02-api', '03-auth', '04-merge', '05-sync',
  '10-core', '20-dashboard', '30-transaksi', '35-scan', '40-struk',
  '50-produk', '60-stok', '70-riwayat', '80-pelanggan', '85-member', '90-laporan',
  '95-pengeluaran', '96-pengaturan', '99-boot'
];

function load(name) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `/kasir/${name}.js?v=4`;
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
        const room = localStorage.getItem('mz_room') || '';
        const solo = localStorage.getItem('mz_solo') === '1';
        // Alur: login -> pilih ruang (/ruang) -> kasir. Tanpa pilihan, kembali ke /ruang.
        if (authConfigured && !room && !solo) { window.__kasirBooted = false; location.replace('/ruang'); return; }
        let cfg = {};
        if (authConfigured && room) {
          const sb = createClient();
          window.__sb = sb;
          const { data, error } = await sb.rpc('room_status', { p_room: room });
          if (!error && data && data.ok && !data.member) { window.__kasirBooted = false; location.replace('/ruang?ganti=1'); return; }
          cfg = { room, storageKey: 'mozaic_kasir_room_' + room };
        }
        window.KASIR_CONFIG = Object.assign({}, window.KASIR_CONFIG, cfg);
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
