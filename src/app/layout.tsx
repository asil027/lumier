import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'LUMIÈRE MAKEUP | Luxury Cosmetics & Beauty Store Pakistan',
  description:
    'Unleash your natural glow with Lumière Makeup — luxury foundations, velvet matte lipsticks, blush palettes, brushes, and long-wear setting sprays crafted for every you.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh flex flex-col bg-[#FFF9F5] text-[#292020]">
        {children}
      </body>
    </html>
  );
}
