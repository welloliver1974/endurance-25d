import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://endurance25d.app'),
  title: 'Endurance 25D',
  description:
    'Five days. 1,030 cars. One clock. A 2.5D arcade racing remaster with day, sunset, night, snow and neon city.',
  applicationName: 'Endurance 25D',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Endurance 25D',
    statusBarStyle: 'black-translucent',
  },
  formatDetection: { telephone: false, email: false, address: false },
  icons: {
    icon: [
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
  openGraph: {
    title: 'Endurance 25D',
    description: 'Five days. 1,030 cars. One clock.',
    type: 'website',
    images: [{ url: '/icons/og-image.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Endurance 25D',
    description: 'Five days. 1,030 cars. One clock.',
    images: ['/icons/og-image.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#070B14',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
