import { NextRequest, NextResponse } from 'next/server';
import { getPresetById } from '@/data/presets';
import { fetchPublicGitHubIncident } from '@/lib/github-fetcher';
import { recordLiveRun } from '@/lib/live-run-store';
import { runRagBaseline } from '@/lib/rag-baseline';
import { DEFAULT_PACK_BUDGET, packContext } from '@/lib/repo-packer';
import { analyzeWithSavant, getSubqConfig, scoreCommitsWithSnap } from '@/lib/subq-client';
import type { IncidentInput, TraceRunResult } from '@/types/chronotrace';

export const maxDuration = 300;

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

  if (body.demoOnly === true) {
    return NextResponse.json(
      { error: 'Cached replay mode is disabled; ChronoTrace executes live traces only.' },
      { status: 400 },
    );
  }

  if (body.mode !== undefined && body.mode !== 'preset' && body.mode !== 'github') {
    return NextResponse.json({ error: 'Invalid mode. Use "preset" or "github".' }, { status: 400 });
  }

  if (
    body.reasoningEffort !== undefined &&
    body.reasoningEffort !== 'low' &&
    body.reasoningEffort !== 'high' &&
    body.reasoningEffort !== 'max'
  ) {
    return NextResponse.json(
      { error: 'Invalid reasoningEffort. Use "low", "high", or "max".' },
      { status: 400 },
    );
  }

  if (!getSubqConfig()) {
    return NextResponse.json(
      { error: 'SUBQ_API_KEY must be configured on the server for live causal tracing.' },
      { status: 503 },
    );
  }

  const sourceMode = body.mode === 'github' ? 'github' : 'preset';
  const reasoningEffort =
    body.reasoningEffort === 'max'
      ? 'max'
      : body.reasoningEffort === 'high'
        ? 'high'
        : 'low';

  let incident: IncidentInput | undefined;
  let presetId = 'custom-github';

  if (sourceMode === 'preset') {
    const requestedId = typeof body.presetId === 'string' ? body.presetId.trim() : '';
    if (!requestedId || requestedId.length > 128) {
      return NextResponse.json({ error: 'Valid presetId is required in preset mode.' }, { status: 400 });
    }
    presetId = requestedId;
    incident = getPresetById(requestedId);
    if (!incident) {
      return NextResponse.json({ error: 'Unknown benchmark preset requested.' }, { status: 404 });
    }
  } else {
    const githubRepo = typeof body.githubRepo === 'string' ? body.githubRepo.trim() : '';
    const stackTrace = typeof body.stackTrace === 'string' ? body.stackTrace : '';
    if (githubRepo.length === 0 || githubRepo.length > 200) {
      return NextResponse.json({ error: 'githubRepo must be 1 to 200 characters.' }, { status: 400 });
    }
    if (stackTrace.length > 32_000) {
      return NextResponse.json({ error: 'stackTrace exceeds 32,000 character limit.' }, { status: 400 });
    }
    const fetched = await fetchPublicGitHubIncident(githubRepo, stackTrace);
    if (!fetched.ok) {
      const status = fetched.code === 'INVALID_INPUT' ? 400 : 502;
      return NextResponse.json({ error: fetched.error }, { status });
    }
    incident = fetched.data;
  }

  const packed = packContext(incident, DEFAULT_PACK_BUDGET);
  if (!packed.ok) {
    return NextResponse.json({ error: packed.error }, { status: 400 });
  }

  const ragBaseline = runRagBaseline(incident, 5);
  const snapResult = await scoreCommitsWithSnap(incident.commits, incident.stackTrace, 35);
  if (!snapResult.ok) {
    return NextResponse.json({ error: snapResult.error }, { status: 502 });
  }

  const savantResult = await analyzeWithSavant(packed.data, snapResult.data, reasoningEffort);
  if (!savantResult.ok) {
    return NextResponse.json({ error: savantResult.error }, { status: 502 });
  }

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
    snapScores: snapResult.data,
    analysis: savantResult.data.analysis,
    ragBaseline,
    usage: savantResult.data.usage,
    reasoningSummary: savantResult.data.reasoningSummary,
  };

  recordLiveRun(result);
  return NextResponse.json(result);
}
