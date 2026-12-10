import { ChronoTraceApp } from '@/components/ChronoTraceApp';
import { getRecordedLiveRun } from '@/lib/live-run-store';
import { buildLiveBenchmarkSpecs, buildPresetSummaries } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

interface WorkbenchPageProps {
  searchParams: Promise<{ preset?: string }>;
}

export default async function WorkbenchPage({ searchParams }: WorkbenchPageProps) {
  const params = await searchParams;
  const subqOnline = Boolean(getSubqConfig());
  const presets = buildPresetSummaries();
  const specs = buildLiveBenchmarkSpecs();
  const initialPresetId = presets.some((p) => p.id === params.preset)
    ? params.preset
    : presets[0]?.id;
  const initialResult = initialPresetId ? getRecordedLiveRun(initialPresetId) : null;

  return (
    <ChronoTraceApp
      presets={presets}
      specs={specs}
      initialPresetId={initialPresetId}
      initialResult={initialResult}
      subqOnline={subqOnline}
    />
  );
}
