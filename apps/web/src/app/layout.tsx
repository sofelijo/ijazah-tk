import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ijazah TK - Sistem Pembuatan Ijazah Digital',
  description: 'Platform SaaS untuk pembuatan dan pencetakan ijazah/sertifikat TK secara massal dengan template visual editor dan verifikasi QR Code.',
  keywords: ['ijazah', 'sertifikat', 'TK', 'taman kanak-kanak', 'cetak ijazah', 'digital'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
