import type { Metadata } from 'next';
import '@fontsource/bungee/400.css';
import '@fontsource/chivo/400.css';
import '@fontsource/chivo/700.css';
import '@fontsource/chivo/900.css';
import '@fontsource/silkscreen/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'CHRONOTRACE // SubQ Savant 4M Arcade Forensics',
  description:
    'Trace multi-commit regressions across your full codebase in one 4M-token SubQ Savant call.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
