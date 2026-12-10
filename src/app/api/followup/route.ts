import { NextRequest, NextResponse } from 'next/server';
import { askSavantFollowUp, getSubqConfig } from '@/lib/subq-client';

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
    return NextResponse.json(
      { error: 'Cached replay IDs are disabled; run a live trace first.' },
      { status: 400 },
    );
  }

  if (previousResponseId.length > 256 || question.length > 8000) {
    return NextResponse.json(
      { error: 'Follow-up inputs exceed allowed length limits.' },
      { status: 400 },
    );
  }

  if (!/^[A-Za-z0-9_.:-]+$/.test(previousResponseId)) {
    return NextResponse.json(
      { error: 'Invalid previousResponseId format.' },
      { status: 400 },
    );
  }

  if (!getSubqConfig()) {
    return NextResponse.json(
      { error: 'SUBQ_API_KEY is required for live follow-up queries.' },
      { status: 503 },
    );
  }

  const liveAnswer = await askSavantFollowUp(previousResponseId, question);
  if (!liveAnswer.ok) {
    const status = liveAnswer.code === 'INVALID_INPUT' ? 400 : 502;
    return NextResponse.json({ error: liveAnswer.error }, { status });
  }

  return NextResponse.json(liveAnswer.data);
}
