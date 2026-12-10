import { PitchDeckClient } from '@/components/PitchDeckClient';
import { buildLiveBenchmarkSpecs } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

export default function PitchPage() {
  const specs = buildLiveBenchmarkSpecs();
  const subqOnline = Boolean(getSubqConfig());

  return <PitchDeckClient specs={specs} subqOnline={subqOnline} />;
}
