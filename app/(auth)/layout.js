import './login.css';

export const metadata = { title: 'Masuk – Mozaic Kasir', description: 'Masuk ke Mozaic Kasir' };
export const viewport = { width: 'device-width', initialScale: 1 };

/* Root layout terpisah (route group) untuk halaman login. */
export default function AuthRootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
