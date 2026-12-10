import { LandingShowcase } from '@/components/LandingShowcase';
import { buildLiveBenchmarkSpecs } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const subqOnline = Boolean(getSubqConfig());
  const specs = buildLiveBenchmarkSpecs();

  return <LandingShowcase specs={specs} subqOnline={subqOnline} />;
}
