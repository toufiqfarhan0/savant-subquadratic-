import { NextRequest, NextResponse } from 'next/server';
import { getPresetById } from '@/data/presets';
import { PRESET_REPLAYS } from '@/data/presets/replays';
import { fetchPublicGitHubIncident } from '@/lib/github-fetcher';
import { runRagBaseline } from '@/lib/rag-baseline';
import { DEFAULT_PACK_BUDGET, packContext } from '@/lib/repo-packer';
import { analyzeWithSavant, getSubqConfig, scoreCommitsWithSnap } from '@/lib/subq-client';
import type { IncidentInput, TraceRunResult } from '@/types/chronotrace';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (!isRecord(body)) {
    return NextResponse.json({ error: 'Request body must be a JSON object.' }, { status: 400 });
  }

  const sourceMode = body.mode === 'github' ? 'github' : 'preset';
  const demoOnly = body.demoOnly === true;
  const reasoningEffort =
    body.reasoningEffort === 'max'
      ? 'max'
      : body.reasoningEffort === 'high'
        ? 'high'
        : 'low';

  let incident: IncidentInput | undefined;
  let presetId = 'custom-github';

  if (sourceMode === 'preset') {
    const requestedId = typeof body.presetId === 'string' ? body.presetId : 'stripe-webhook-pool-deadlock';
    presetId = requestedId;
    incident = getPresetById(requestedId);
    if (!incident) {
      return NextResponse.json({ error: `Unknown presetId: ${requestedId}` }, { status: 404 });
    }
  } else {
    const githubRepo = typeof body.githubRepo === 'string' ? body.githubRepo : '';
    const stackTrace = typeof body.stackTrace === 'string' ? body.stackTrace : '';
    const fetched = await fetchPublicGitHubIncident(githubRepo, stackTrace);
    if (!fetched.ok) {
      return NextResponse.json({ error: fetched.error }, { status: 400 });
    }
    incident = fetched.data;
  }

  const packed = packContext(incident, DEFAULT_PACK_BUDGET);
  if (!packed.ok) {
    return NextResponse.json({ error: packed.error }, { status: 400 });
  }

  const ragBaseline = runRagBaseline(incident, 5);
  const subqConfig = getSubqConfig();

  // Try live SubQ Snap + Savant unless demoOnly is explicitly requested or API key missing
  if (!demoOnly && subqConfig) {
    const snapScores = await scoreCommitsWithSnap(incident.commits, incident.stackTrace, 35);
    const savantResult = await analyzeWithSavant(packed.data, snapScores, reasoningEffort);

    if (savantResult.ok) {
      const result: TraceRunResult = {
        mode: 'live-subq',
        presetId,
        repoName: incident.repoName,
        responseId: savantResult.data.responseId,
        conversationId: savantResult.data.conversationId,
        packedStats: {
          estimatedTokens: packed.data.estimatedTokens,
          maxTokens: packed.data.maxTokens,
          includedFilesCount: packed.data.includedFilesCount,
          includedCommitsCount: packed.data.includedCommitsCount,
          totalCommitsCount: packed.data.totalCommitsCount,
        },
        snapScores,
        analysis: savantResult.data.analysis,
        ragBaseline,
        usage: savantResult.data.usage,
        reasoningSummary: savantResult.data.reasoningSummary,
      };
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: savantResult.error }, { status: 502 });
  }

  // Honest cached replay fallback for curated presets when demoOnly or offline
  const replay = PRESET_REPLAYS[presetId];
  if (!replay) {
    return NextResponse.json(
      { error: 'Live SubQ API key required for custom GitHub repositories.' },
      { status: 400 },
    );
  }

  const fallbackResult: TraceRunResult = {
    mode: 'cached-replay',
    presetId,
    repoName: incident.repoName,
    responseId: `replay_${presetId}`,
    conversationId: `replay_conv_${presetId}`,
    packedStats: {
      estimatedTokens: packed.data.estimatedTokens,
      maxTokens: packed.data.maxTokens,
      includedFilesCount: packed.data.includedFilesCount,
      includedCommitsCount: packed.data.includedCommitsCount,
      totalCommitsCount: packed.data.totalCommitsCount,
    },
    snapScores: replay.snapScores,
    analysis: replay.analysis,
    ragBaseline,
    usage: {
      inputTokens: 0,
      cachedTokens: 0,
      outputTokens: 0,
      reasoningTokens: 0,
      totalTokens: 0,
      latencyMs: 120,
      estimatedCostUsd: 0,
    },
    reasoningSummary: replay.reasoningSummary,
  };

  return NextResponse.json(fallbackResult);
}
