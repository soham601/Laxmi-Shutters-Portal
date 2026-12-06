import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Laxmi Shutters ERP',
  description: 'Rolling shutter business operations, quotations, orders, and inventory',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050505] text-neutral-100 antialiased">
        {children}
      </body>
    </html>
  );
}