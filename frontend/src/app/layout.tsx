import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'TraffIQ | Network Traffic Intelligence',
  description:
    'Android App Network Traffic Intelligence & Privacy Analysis Platform. Analyze, tag, and report on network traffic from Burp Suite exports.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-navy-950 text-slate-200 min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
