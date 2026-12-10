import { NextResponse } from 'next/server';
import { INCIDENT_PRESETS } from '@/data/presets';
import { estimateTokens } from '@/lib/repo-packer';

export async function GET() {
  const summaries = INCIDENT_PRESETS.map((preset) => {
    const approxText =
      preset.stackTrace +
      preset.files.map((f) => f.content).join('\n') +
      preset.commits.map((c) => c.diff + c.message).join('\n');
    return {
      id: preset.id,
      repoName: preset.repoName,
      branch: preset.branch,
      title: preset.title,
      summary: preset.summary,
      stackTrace: preset.stackTrace,
      filesCount: preset.files.length,
      commitsCount: preset.commits.length,
      culpritCount: preset.knownCulpritShas?.length ?? 0,
      estimatedTokens: estimateTokens(approxText),
    };
  });

  return NextResponse.json({ presets: summaries });
}
