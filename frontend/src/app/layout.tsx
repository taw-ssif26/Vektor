import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/context/AppContext';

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
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-[#f5f8fd] text-zinc-900 dark:bg-[#070b19] dark:text-[#f8fafc] selection:bg-emerald-500/25 selection:text-emerald-200">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
