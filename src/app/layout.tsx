import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ChronoTrace — 4M-Token Causal Incident Time-Machine | SubQ Savant',
  description:
    'Ingest an entire codebase, git history, and stack trace in one SubQ Savant 4M-token request paired with SubQ Snap triage to pinpoint multi-commit regressions RAG misses.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-[#D4A72C]/30 selection:text-[#E8EEF8]">
        {children}
      </body>
    </html>
  );
}
