import './kasir.css';

export const metadata = {
  title: 'Mozaic Kasir',
  description: 'Aplikasi Point of Sale (kasir) Mozaic'
};
export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
