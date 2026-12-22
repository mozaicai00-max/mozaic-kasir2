import './multikasir.css';

export const metadata = { title: 'Multi-Kasir – Mozaic', description: 'Manajemen Multi-Kasir Mozaic Kasir' };
export const viewport = { width: 'device-width', initialScale: 1 };

/* Root layout terpisah (route group): halaman ini dimuat sebagai dokumen sendiri,
   sehingga CSS dan variabel globalnya tidak bentrok dengan halaman Kasir. */
export default function MultiRootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
