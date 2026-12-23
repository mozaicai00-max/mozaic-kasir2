/* Autentikasi lokal. Mode berdiri sendiri: pengguna langsung "masuk" sebagai pemilik toko
   dengan semua hak akses, tanpa token dari luar.
   Untuk login sungguhan nanti: isi session() dari cookie/JWT (route /api/auth/*),
   dan kembalikan {username, perms:{menu,trx,prod,hist,rep,exp,set}} dari cashier() untuk kasir terbatas. */
window.Auth = (function () {
  var KEY = 'mozaic_multikasir_v1'; // data Multi-Kasir (dikelola di /multi-kasir)
  var acct = null; // akun pemilik (Google/email) yang sedang login
  try {
    fetch('/auth/me', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && (j.email || j.anonymous)) acct = j; })
      .catch(function () {});
  } catch (e) {}
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  return {
    session: function () { return { user: 'Pemilik', owner: true }; },
    account: function () { return acct; },
    // keluar dari akun Google/email pemilik, lalu kembali ke halaman login
    signOut: function () {
      fetch('/auth/signout', { method: 'POST', credentials: 'same-origin' })
        .catch(function () {}).then(function () { location.href = '/login'; });
    },
    // akun kasir yang sedang login (aktif), atau null = pemilik dengan akses penuh
    cashier: function () {
      var m = read();
      if (!m || !m.session) return null;
      return (m.cashiers || []).find(function (x) { return x.id == m.session.id && x.status === 'on'; }) || null;
    },
    logout: function () {
      var m = read();
      if (!m) return;
      m.session = null;
      try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {}
    }
  };
})();
