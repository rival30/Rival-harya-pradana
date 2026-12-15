import './globals.css';

export const metadata = { title: 'Bucket Storage', description: 'Simulasi cloud bucket storage' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
