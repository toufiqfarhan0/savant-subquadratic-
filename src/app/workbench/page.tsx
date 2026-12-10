import { ChronoTraceApp } from '@/components/ChronoTraceApp';
import { buildPresetSummaries, buildReplayResult } from '@/lib/preset-view-data';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

interface WorkbenchPageProps {
  searchParams: Promise<{ preset?: string }>;
}

export default async function WorkbenchPage({ searchParams }: WorkbenchPageProps) {
  const params = await searchParams;
  const subqOnline = Boolean(getSubqConfig());
  const presets = buildPresetSummaries();
  const initialResult = buildReplayResult(params.preset);

  return (
    <ChronoTraceApp
      presets={presets}
      initialResult={initialResult}
      subqOnline={subqOnline}
    />
  );
}
