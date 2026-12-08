import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/context/AppContext';

export const metadata: Metadata = {
  title: 'Vektor // Astral Monolith Learning & Grand Contest Platform',
  description:
    'Invitation-only HTML, CSS & JavaScript learning segments, multi-file browser code playground, instructor evaluation engine, and Grand Final Programming Contest.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-zinc-50 text-zinc-950 dark:bg-[#090814] dark:text-[#eef2f8] selection:bg-emerald-400/25 selection:text-emerald-200">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
