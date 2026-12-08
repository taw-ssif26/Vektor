import type { Metadata } from 'next';
import {
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/context/AppContext';

const fontSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const fontDisplay = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const fontSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CodeSphere — Learn. Build. Solve. Compete.',
  description:
    'A premium learning platform for HTML, CSS & JavaScript with interactive tutorials, multi-file browser coding playground, verifiable certificates, and a Grand Contest.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${fontSans.variable} ${fontDisplay.variable} ${fontSerif.variable} ${fontMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen font-sans bg-[#F4FAF6] text-[#051F20] dark:bg-[#051F20] dark:text-[#DAF1DE] selection:bg-[#8EB69B]/35 selection:text-[#051F20] dark:selection:bg-[#8EB69B]/30 dark:selection:text-[#DAF1DE]">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
