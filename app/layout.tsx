import type { Metadata, Viewport } from 'next';
import { Fraunces, Hanken_Grotesk, DM_Mono } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { PaperField } from '@/components/paper-field';
import { ThemeToggle } from '@/components/theme-toggle';
import { Providers } from '@/components/Providers';
import { Toaster } from 'sonner';
import messages from '@/messages/en.json';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--font-fraunces', display: 'swap' });
const hanken = Hanken_Grotesk({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-hanken', display: 'swap' });
const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-dm-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'Ledger — Francis Reuben R',
  description: 'A personal finance ledger. Every number is real.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3ead7' },
    { media: '(prefers-color-scheme: dark)', color: '#1e1b16' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${fraunces.variable} ${hanken.variable} ${dmMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('theme');if(t){document.documentElement.dataset.theme=t;}else if(window.matchMedia('(prefers-color-scheme:dark)').matches){document.documentElement.dataset.theme='dark';}}catch(e){}})()` }} />
      </head>
      <body>
        <PaperField />
        <div className="fixed right-4 top-4 z-50"><ThemeToggle /></div>
        <Providers>
          <NextIntlClientProvider messages={messages}>
            <div className="relative z-[1] flex min-h-dvh flex-col">{children}</div>
          </NextIntlClientProvider>
        </Providers>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
