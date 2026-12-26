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
app/(auth)/     halaman /login (Slide 1) dan /ruang (Slide 2), layout dan CSS sendiri
supabase/       schema.sql: tabel, aturan akses (RLS), dan fungsi untuk ruang sinkron
app/auth/       rute server: callback (tukar kode jadi sesi), signout, denied, me
lib/            auth-config.js, supabase/{client,server,middleware}.js
middleware.js   gerbang login: semua halaman wajib login kecuali /login dan /auth/*
app/(kasir)/    halaman Kasir ( / ) : layout, page, CSS asli (kasir.css)
app/(multi)/    halaman Multi-Kasir ( /multi-kasir ) : layout sendiri + CSS sendiri (route group,
                dimuat sebagai dokumen terpisah supaya CSS/variabel tidak bentrok dengan Kasir)
components/     Shell + KasirLoader (Kasir), MultiKasirShell + MultiKasirLoader (Multi-Kasir)
public/kasir/   modul aplikasi, dimuat berurutan oleh KasirLoader
  00-config.js      pengaturan (kunci storage, ruang aktif, jeda polling)
  01-storage.js     Store.load / Store.save  <-- titik sambung database
  02-api.js         Api (fetch aman, tidak pernah melempar error)
  03-auth.js        Auth: akun login (/auth/me), keluar akun, sesi kasir lokal
  04-merge.js       penggabungan 3 arah data kasir antar perangkat
  05-sync.js        Sync: simpan/ambil data ruang, real-time + polling, mode offline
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
- Semua `parent.*`, `postMessage`, dan `window.__ksTok`. Pemilik kini masuk lewat **Google atau email** (lihat bagian Login).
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

## Sinkron data antar perangkat (ruang)

Alur masuk: **Slide 1** `/login` (Google, email, atau **Lanjut Tanpa Login**) lalu **Slide 2** `/ruang`
(ID Ruang + Password Ruang). Semua perangkat dengan kombinasi yang sama berbagi data kasir yang sama
secara real-time, walau akunnya berbeda atau tanpa login.

- Ruang belum ada: dibuat otomatis dengan password yang diketik (data kasir perangkat itu menjadi isi awal ruang).
- Ruang sudah ada: password dicek di database (bcrypt). Cocok: langsung terhubung.
- "Pakai tanpa ruang" tetap tersedia: data hanya di perangkat itu dan tidak masuk ke database.
- Data tetap disimpan di localStorage sebagai cache, jadi kasir bisa jualan saat offline dan menyinkronkan sendiri saat tersambung.

### Pengaturan database (sekali jalan)

1. Supabase: **SQL Editor, New query**, tempel seluruh isi `supabase/schema.sql`, lalu **Run** (aman dijalankan ulang).
2. Supabase: **Authentication, Sign In / Providers**, aktifkan **Allow anonymous sign-ins** (untuk tombol "Lanjut Tanpa Login").
3. Tidak ada variabel Vercel baru. Variabel Supabase yang sudah ada tetap dipakai. Setelah deploy, tes di dua perangkat.

### Cara kerja dan keamanan

- Klien **tidak pernah** membaca atau menulis tabel langsung. Semua lewat fungsi SQL (`join_room`, `get_state`, `save_state`, dst.),
  dan hanya anggota ruang yang bisa mengakses datanya (Row Level Security). Password disimpan sebagai bcrypt.
- Anti tebak password: 5 kali salah per pengguna atau 12 kali per ruang dalam 10 menit mengunci sementara.
- Dua perangkat yang mengubah data bersamaan digabung otomatis (`public/kasir/04-merge.js`): transaksi dan produk
  dari kedua sisi dipertahankan, stok digabung sebagai selisih (jual 1 di A dan 2 di B = stok berkurang 3),
  dan bila nomor transaksi kembar, nomor transaksi yang baru dibuat belakangan diganti nomor berikutnya.
- Real-time memakai Supabase Realtime. Bila terputus, polling tiap 8 detik menjadi cadangan.
- `ALLOWED_EMAILS` hanya membatasi akun Google/email. Tamu masuk lewat Room ID + password.

### Member / Keanggotaan

Menu **Member** (khusus akun dengan hak "Pengaturan"):
- **Impor Excel/CSV**: file `.xlsx` atau `.csv` dengan dua kolom, **ID Member** (mis. `BSN-001`) dan **Nama Anggota**. Judul kolom boleh ada atau tidak.
  Ada pratinjau (baru, diperbarui, sama, dilewati beserta alasannya) sebelum disimpan. Mengimpor file yang sama lagi tidak membuat data ganda,
  dan ID yang sama (huruf besar/kecil diabaikan) hanya memperbarui nama. Hanya lembar pertama yang dibaca. Format `.xls` lama tidak didukung.
- **Di halaman transaksi**: kolom **ID Member** (ketik lalu Enter, atau tombol **Scan** kamera). Pemindai barcode USB juga bisa dipakai
  di kolom pencarian produk: kode yang tidak cocok dengan produk dicek sebagai ID member. Nama member tampil di keranjang dan dicatat
  di transaksi, struk, dan riwayat. Selama member dipilih, harga anggota produk (bila diisi) dipakai.
- **Pengaturan diskon member**: Nonaktif, **Otomatis** untuk semua member (persentase atau nominal Rupiah), atau **Manual** (kasir mengisi
  potongan per transaksi). Potongan dihitung dari total setelah diskon transaksi dan tidak pernah melebihi total belanja.
- Daftar member memuat jumlah transaksi, total belanja, dan total hemat, plus riwayat belanja per member. Member disimpan sebagai pelanggan
  bertipe Anggota, sehingga ikut tersinkron antar perangkat. Mereka tidak ditampilkan di daftar Pelanggan biasa.
- Pembaca Excel memakai JSZip (`public/vendor/jszip.min.js`), dimuat hanya saat Anda mengimpor.

### Halaman Pengaturan Kasir (tab)

Empat tab horizontal: **Profil & Branding Toko** (nama toko, struk, pajak, logo, QRIS; tombol Simpan menempel di bawah),
**Ruang Sinkron & Akun**, **Multi-Kasir**, dan **Pembersihan Data**. Isian yang belum disimpan tidak hilang saat pindah tab.

Di tab Ruang Sinkron & Akun, akun yang login dengan Google/email bisa **mengubah password ruang** (opsional: keluarkan semua
perangkat lain) dan **mengubah ID ruang** (data ikut pindah, perangkat lain harus memasukkan ID baru). Tamu tidak bisa mengubahnya.
Fungsinya ada di `supabase/schema.sql` (`change_room_password`, `rename_room`), jadi jalankan ulang file itu di Supabase setelah memperbarui kode.

### Batasan

- Data Multi-Kasir (akun kasir tambahan dan link undangan) tetap lokal per perangkat, belum ikut tersinkron.
- Bila dua perangkat mengubah kolom yang sama persis dalam waktu bersamaan, perubahan perangkat yang terakhir menggabung yang dipakai.
- Pembatalan transaksi yang sama di dua perangkat bersamaan dapat menambah stok dua kali.
- Batas ukuran data ruang 12 MB (termasuk logo dan gambar QRIS toko). Penyimpanan browser ±5 MB per alamat.

## Catatan

- Data hanya ada di browser dan perangkat yang dipakai. Gunakan *Pengaturan → Unduh cadangan data* secara berkala.
- Membersihkan data situs di browser akan menghapus data kasir.
- Kamera untuk scan barcode butuh HTTPS (Vercel sudah HTTPS) atau `localhost`.

## Login (Google atau email)

Semua halaman dikunci oleh `middleware.js`. Pengguna belum login diarahkan ke `/login`, yang menawarkan
**Masuk dengan Google** atau **tautan masuk lewat email** (tanpa password). Dibangun di atas Supabase Auth.

### Pengaturan sekali jalan

1. **Supabase**: buat project di supabase.com. Di *Project Settings → API* salin **Project URL** dan **anon public key**.
2. **Google**: di console.cloud.google.com buat *OAuth client ID* (tipe Web application).
   Isi *Authorized redirect URI* dengan `https://<ref-project>.supabase.co/auth/v1/callback`.
   Salin Client ID dan Client Secret, lalu tempel di Supabase: *Authentication → Providers → Google → Enable*.
3. **Alamat situs**: di Supabase *Authentication → URL Configuration* isi **Site URL** dengan alamat Vercel Anda dan
   tambahkan ke **Redirect URLs**: `https://alamat-anda.vercel.app/auth/callback` dan `http://localhost:3000/auth/callback`.
4. **Email**: *Authentication → Providers → Email* sudah aktif secara bawaan. Layanan email bawaan Supabase dibatasi
   beberapa email per jam. Untuk dipakai sungguhan, pasang SMTP sendiri (*Authentication → SMTP Settings*).
5. **Vercel**: di *Project → Settings → Environment Variables* isi
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan (disarankan) `ALLOWED_EMAILS`,
   lalu **Redeploy** (variabel `NEXT_PUBLIC_*` hanya terbaca saat build).
6. **Lokal**: salin `.env.local.example` menjadi `.env.local` dan isi nilainya.

### Perilaku penting

- `ALLOWED_EMAILS` (pisahkan dengan koma, tidak peka huruf besar) membatasi siapa yang boleh masuk. Jika kosong,
  semua akun yang berhasil login Google/email diterima.
- Jika variabel Supabase belum diisi: di lokal (`npm run dev`) login dilewati, di produksi situs **terkunci** dan
  `/login` menampilkan pesan "Login belum dikonfigurasi".
- Tautan email harus dibuka di **browser yang sama** dengan tempat Anda memintanya.
- Hanya gunakan **anon key** (publik). Jangan pernah menaruh `service_role key` di proyek ini.
- Login hanya memastikan siapa yang masuk. Data kasir tetap tersimpan di browser (bukan per akun), dan berkas JS di
  `/kasir/` dan `/multikasir/` tetap bisa diunduh siapa saja (tidak ada rahasia di dalamnya).
- Kasir yang memakai link undangan perlu sesi login pemilik di browser yang sama.
