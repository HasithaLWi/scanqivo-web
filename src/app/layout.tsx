import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { WebAuthProvider } from '@/context/WebAuthContext';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Scanqivo — Android App Download & Portal',
  description:
    'Download Scanqivo for Android: smart stock management, QR & Barcode Studio, and wireless External POS Scanner.',
  keywords: ['Scanqivo', 'Android App', 'QR & Barcode Studio', 'External POS Scanner'],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-[#F4F7F5] text-[#0F172A]"
      >
        <WebAuthProvider>{children}</WebAuthProvider>
      </body>
    </html>
  );
}
