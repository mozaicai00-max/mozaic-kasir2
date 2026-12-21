# Mozaic Kasir 2 (berdiri sendiri)

Aplikasi Point of Sale (produk, transaksi, stok, riwayat, laporan Excel/PDF, pengeluaran, pelanggan, struk, scan barcode).
Dibangun dengan Next.js (App Router) dan siap di-deploy ke Vercel. Data disimpan di `localStorage` browser, tanpa database.

## Menjalankan lokal

```bash
npm install
npm run dev          # http://localhost:3000
# atau mode produksi:
npm run build && npm start
```

Butuh Node.js 18.18 atau lebih baru.

## Deploy ke Vercel

**Lewat CLI**
```bash
npm i -g vercel
vercel          # preview
vercel --prod   # produksi
```

**Lewat GitHub**
1. Push folder ini ke repo GitHub.
2. Di dashboard Vercel: *Add New → Project → Import* repo tersebut.
3. Framework terdeteksi otomatis sebagai Next.js. Klik *Deploy*. Tidak ada environment variable yang wajib.

## Struktur proyek

```
app/            layout, halaman, CSS asli (kasir.css)
components/     Shell (sidebar + area konten) dan KasirLoader (memuat modul berurutan)
public/kasir/   modul aplikasi, dimuat berurutan oleh KasirLoader
  00-config.js      pengaturan (kunci storage, apiBase, syncEnabled)
  01-storage.js     Store.load / Store.save  <-- titik sambung database
  02-api.js         Api (fetch aman) dan Sync (opsional, default mati)
  03-auth.js        Auth lokal (pengguna langsung masuk sebagai pemilik)
  10-core.js        state S, helper, navigasi go(), form(), modal()
  20..96-*.js       fitur: dashboard, transaksi, scan, struk, produk, stok,
                    riwayat, pelanggan, laporan, pengeluaran, pengaturan
  99-boot.js        start
public/vendor/  zxing.min.js (pemindai barcode cadangan, di-host sendiri)
```

Urutan modul ada di `components/KasirLoader.js`. Modul fitur sengaja tetap berbentuk
script klasik berbagi satu state `S`, supaya logika kasir asli tidak berubah.

## Yang berbeda dari versi di dalam iframe

Dihapus karena bergantung pada server Mozaic-AI-MM:
- Semua `parent.*`, `postMessage`, dan `window.__ksTok` (pengguna kini langsung masuk).
- Menu **Multi-Kasir** (akun kasir tambahan, link undangan, upgrade slot lewat QRIS Mozaic) dan halaman iframe-nya.
- Pemeriksaan status pembayaran Multi-Kasir (`/api/pay/status`) beserta popup "Pembayaran diterima/ditolak".
- Login kasir lewat undangan (`/api/kc/login`, `/api/kc/sync`) dan penggabungan data multi-perangkat.

Semua fitur kasir lainnya tidak diubah. Kunci `localStorage` tetap `mozaic_kasir_v1`, jadi
cadangan/data lama di browser yang sama tetap terbaca.

## Fallback API

`Api.post()` tidak pernah melempar error. Jika endpoint 404/405, jaringan gagal, atau timeout,
hasilnya `{ok:false,_nf:true}` dan endpoint itu dilewati sampai halaman dimuat ulang.
Sinkronisasi (`Sync`) default **mati**, jadi tidak ada request jaringan sama sekali.

## Bagian yang sebaiknya jadi API route Vercel

Buat file di `app/api/.../route.js`, lalu set `syncEnabled: true` di `public/kasir/00-config.js`.

| Endpoint | Fungsi | Catatan |
|---|---|---|
| `POST /api/kasir/sync` | simpan/ambil seluruh state toko (`S`) | Paling berguna. Terima `{ks, ver}`, balas `{ok, saved, ver}` atau `{ok, full:true, ks, ver}` bila server lebih baru. Simpan di Vercel Postgres/KV/Supabase. |
| `POST /api/kc/login` | login kasir tambahan | Balas `{ok, sess, c:{username, perms}, ks, ver}`. Perlu bagian Multi-Kasir ditulis ulang. |
| `POST /api/kc/sync` | sinkron untuk kasir tambahan | Sama seperti `/api/kasir/sync` tetapi berbasis sesi. |
| `POST /api/pay/status` | status pembayaran | Hanya perlu jika Anda menjual slot Multi-Kasir. |

Menyambung database untuk penyimpanan utama (bukan sekadar cadangan): ubah `Store.load()` dan `Store.save()`
di `public/kasir/01-storage.js`. Bentuk data `S` (`prod, cust, tx, mv, held, seq, exp, set`) tetap sama.
Login sungguhan: isi `Auth.session()` dan `Auth.cashier()` di `03-auth.js`; `cashier()` boleh mengembalikan
`{username, perms:{menu,trx,prod,hist,rep,exp,set}}` untuk membatasi menu.

## Catatan

- Data hanya ada di browser dan perangkat yang dipakai. Gunakan *Pengaturan → Unduh cadangan data* secara berkala.
- Membersihkan data situs di browser akan menghapus data kasir.
- Kamera untuk scan barcode butuh HTTPS (Vercel sudah HTTPS) atau `localhost`.
