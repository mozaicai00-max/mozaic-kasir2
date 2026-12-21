/* Autentikasi lokal. Mode berdiri sendiri: pengguna langsung "masuk" sebagai pemilik toko
   dengan semua hak akses, tanpa token dari luar.
   Untuk login sungguhan nanti: isi session() dari cookie/JWT (route /api/auth/*),
   dan kembalikan {username, perms:{menu,trx,prod,hist,rep,exp,set}} dari cashier() untuk kasir terbatas. */
window.Auth = {
  session: function () { return { user: 'Pemilik', owner: true }; },
  cashier: function () { return null; }, // null = pemilik (akses penuh)
  logout: function () {}
};
