import { NextRequest, NextResponse } from 'next/server';
import { askSavantFollowUp, getSubqConfig } from '@/lib/subq-client';
import type { FollowUpAnswer } from '@/types/chronotrace';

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
    return NextResponse.json({ error: 'Body must be an object.' }, { status: 400 });
  }

  const previousResponseId =
    typeof body.previousResponseId === 'string' ? body.previousResponseId.trim() : '';
  const question = typeof body.question === 'string' ? body.question.trim() : '';

  if (!previousResponseId || !question) {
    return NextResponse.json(
      { error: 'Both previousResponseId and question are required.' },
      { status: 400 },
    );
  }

  if (previousResponseId.startsWith('replay_')) {
    const replayAnswer: FollowUpAnswer = {
      mode: 'cached-replay',
      responseId: `replay_followup_${Date.now()}`,
      previousResponseId,
      answer:
        'Cached Replay Mode: In live SubQ mode, this question resumes the 4M-token server-side state via previous_response_id so Savant answers using cached_tokens at $0.01/M without re-uploading the repo.',
      usage: {
        inputTokens: 0,
        cachedTokens: 0,
        outputTokens: 0,
        reasoningTokens: 0,
        totalTokens: 0,
        latencyMs: 40,
        estimatedCostUsd: 0,
      },
    };
    return NextResponse.json(replayAnswer);
  }

  if (!getSubqConfig()) {
    return NextResponse.json(
      { error: 'SUBQ_API_KEY is required for live follow-up queries.' },
      { status: 503 },
    );
  }

  const liveAnswer = await askSavantFollowUp(previousResponseId, question);
  if (!liveAnswer.ok) {
    return NextResponse.json({ error: liveAnswer.error }, { status: 502 });
  }

  return NextResponse.json(liveAnswer.data);
}
