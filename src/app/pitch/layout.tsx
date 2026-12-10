import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'ChronoTrace — Creative Mode Pitch Deck',
  description:
    'Eight-slide Creative Mode presentation on SubQ Savant 4M and SubQ Snap 1.3 causal incident forensics.',
};

export default function PitchLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
