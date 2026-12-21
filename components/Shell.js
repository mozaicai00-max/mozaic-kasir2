'use client';
import { memo } from 'react';

/* Kerangka halaman: sidebar + area konten + toast.
   Isinya diisi/diubah oleh modul di /public/kasir (applyBrand, go, toast), jadi
   komponen ini sengaja statis dan tidak pernah dirender ulang. */
function Shell() {
  return (
    <>
      <aside>
        <div className="kbrand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Kasir Mozaic" />
          <small>Point of Sale &middot; Mozaic-AI-MM</small>
        </div>
        <div id="nav" style={{ display: 'contents' }} />
      </aside>
      <main id="v" />
      <div id="toast" />
    </>
  );
}
export default memo(Shell, () => true);
