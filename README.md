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
app/(kasir)/    halaman Kasir ( / ) : layout, page, CSS asli (kasir.css)
app/(multi)/    halaman Multi-Kasir ( /multi-kasir ) : layout sendiri + CSS sendiri (route group,
                dimuat sebagai dokumen terpisah supaya CSS/variabel tidak bentrok dengan Kasir)
components/     Shell + KasirLoader (Kasir), MultiKasirShell + MultiKasirLoader (Multi-Kasir)
public/kasir/   modul aplikasi, dimuat berurutan oleh KasirLoader
  00-config.js      pengaturan (kunci storage, apiBase, syncEnabled)
  01-storage.js     Store.load / Store.save  <-- titik sambung database
  02-api.js         Api (fetch aman) dan Sync (opsional, default mati)
  03-auth.js        Auth lokal (pengguna langsung masuk sebagai pemilik)
  10-core.js        state S, helper, navigasi go(), form(), modal()
  20..96-*.js       fitur: dashboard, transaksi, scan, struk, produk, stok,
                    riwayat, pelanggan, laporan, pengeluaran, pengaturan
  99-boot.js        start
public/multikasir/  modul Multi-Kasir, dimuat berurutan oleh MultiKasirLoader
  00-config.js      pengaturan (kunci storage, alamat kasir utama)
  01-storage.js     MKStore.load / MKStore.save  <-- titik sambung database Multi-Kasir
  10-core.js        data S, helper, kuota slot, toast/modal, hash password
  20-views.js       tab: daftar kasir, tambah kasir, share link, hak akses, paket, riwayat, uji login
  30-actions.js     aksi tombol (edit, reset password, aktif/nonaktif, hapus, link undangan)
  40-forms.js       form tambah kasir dan login kasir
  99-boot.js        penjaga akses dan start
public/vendor/  zxing.min.js (pemindai barcode cadangan, di-host sendiri)
```

Urutan modul ada di `components/KasirLoader.js`. Modul fitur sengaja tetap berbentuk
script klasik berbagi satu state `S`, supaya logika kasir asli tidak berubah.

## Yang berbeda dari versi di dalam iframe

Dihapus atau dinonaktifkan karena bergantung pada server Mozaic-AI-MM:
- Semua `parent.*`, `postMessage`, dan `window.__ksTok` (pengguna kini langsung masuk).
- Alur **Beli / perpanjang kasir tambahan** di Multi-Kasir (tagihan, unggah bukti bayar, validasi admin,
  `/api/pay/*`): tombolnya nonaktif dengan pesan bahwa kasir tambahan berbayar hanya tersedia di situs resmi mozaic-ai-mm.com. Kuota gratis 3 kasir tetap normal.
- Pemeriksaan status pembayaran dan popup "Pembayaran diterima/ditolak" (`/api/pay/status`).
- Login kasir lewat server (`/api/kc/login`, `/api/kc/sync`) dan penggabungan data multi-perangkat.

## Multi-Kasir (di /multi-kasir)

Dibuka dari **Pengaturan Kasir → Kelola Multi-Kasir**. Semua berjalan di `localStorage`
(kunci `mozaic_multikasir_v1`): tambah/ubah/hapus akun kasir, hak akses per kasir, link undangan, uji login, riwayat aktivitas.
- Link undangan berbentuk `https://alamat-anda/#kasir=<token>`. Karena data lokal, link hanya berlaku di
  browser yang sama dengan tempat admin membuatnya.
- Kasir yang sedang login hanya melihat menu sesuai hak aksesnya dan tidak bisa membuka `/multi-kasir`.
- Keamanan di sini hanya di sisi browser. Untuk keamanan nyata, hak akses dan login harus diperiksa di server.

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
| `POST /api/pay/create`, `/api/pay/claim`, `/api/pay/status` | pembayaran slot kasir tambahan | Hanya jika Anda menjual slot Multi-Kasir. Lalu aktifkan lagi alur beli di `public/multikasir/20-views.js` (tab Paket & Upgrade). |

Menyambung database untuk penyimpanan utama (bukan sekadar cadangan): ubah `Store.load()` dan `Store.save()`
di `public/kasir/01-storage.js`. Bentuk data `S` (`prod, cust, tx, mv, held, seq, exp, set`) tetap sama.
Login sungguhan: isi `Auth.session()` dan `Auth.cashier()` di `03-auth.js`; `cashier()` boleh mengembalikan
`{username, perms:{menu,trx,prod,hist,rep,exp,set}}` untuk membatasi menu.

## Catatan

- Data hanya ada di browser dan perangkat yang dipakai. Gunakan *Pengaturan → Unduh cadangan data* secara berkala.
- Membersihkan data situs di browser akan menghapus data kasir.
- Kamera untuk scan barcode butuh HTTPS (Vercel sudah HTTPS) atau `localhost`.
