import type { Metadata, Viewport } from 'next';
import './globals.css';

const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Noto+Sans:wght@500;600&family=Noto+Sans+Arabic:wght@500;600&family=Noto+Sans+Armenian:wght@500;600&family=Noto+Sans+Bengali:wght@500;600&family=Noto+Sans+Devanagari:wght@500;600&family=Noto+Sans+Ethiopic:wght@500;600&family=Noto+Sans+Georgian:wght@500;600&family=Noto+Sans+Gujarati:wght@500;600&family=Noto+Sans+Gurmukhi:wght@500;600&family=Noto+Sans+Hebrew:wght@500;600&family=Noto+Sans+JP:wght@500;600&family=Noto+Sans+KR:wght@500;600&family=Noto+Sans+Kannada:wght@500;600&family=Noto+Sans+Khmer:wght@500;600&family=Noto+Sans+Lao:wght@500;600&family=Noto+Sans+Malayalam:wght@500;600&family=Noto+Sans+Myanmar:wght@500;600&family=Noto+Sans+Oriya:wght@500;600&family=Noto+Sans+SC:wght@500;600&family=Noto+Sans+Sinhala:wght@500;600&family=Noto+Sans+TC:wght@500;600&family=Noto+Sans+Tamil:wght@500;600&family=Noto+Sans+Telugu:wght@500;600&family=Noto+Sans+Thai:wght@500;600&display=swap';

export const metadata: Metadata = {
  title: 'A Rose Made of Love',
  description:
    'Interactive 3D love proposal experience featuring 22,000 “I love you” phrases in 117 languages, an animated proposal couple, and a living 3D universe.',
  icons: {
    icon: '/icon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#080105',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={GOOGLE_FONTS_HREF} rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
