import { LandingShowcase } from '@/components/LandingShowcase';
import { buildLandingPresetItems } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const subqOnline = Boolean(getSubqConfig());
  const presets = buildLandingPresetItems();

  return <LandingShowcase presets={presets} subqOnline={subqOnline} />;
}
