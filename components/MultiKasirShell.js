'use client';
import { memo } from 'react';

/* Kerangka halaman Multi-Kasir: sidebar tab + area konten + toast.
   Diisi oleh modul di /public/multikasir, jadi sengaja statis. */
function MultiKasirShell() {
  return (
    <>
      <aside>
        <h1>Mozaic Kasir</h1>
        <small>Manajemen Multi-Kasir</small>
        <button className="nv" type="button" onClick={() => { window.location.href = '/#pengaturan'; }}>
          &larr; Pengaturan Kasir
        </button>
        <div id="nav" style={{ display: 'contents' }} />
      </aside>
      <main id="v" />
      <div id="toast" />
    </>
  );
}
export default memo(MultiKasirShell, () => true);
