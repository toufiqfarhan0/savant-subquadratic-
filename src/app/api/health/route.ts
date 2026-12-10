import { NextResponse } from 'next/server';
import { getSubqConfig } from '@/lib/subq-client';

export async function GET() {
  const config = getSubqConfig();
  return NextResponse.json({
    ok: true,
    service: 'chronotrace',
    subqConfigured: Boolean(config),
    models: {
      savant: 'subq-savant-1.4',
      snap: 'subq-snap-1.3',
    },
    timestamp: new Date().toISOString(),
  });
}
