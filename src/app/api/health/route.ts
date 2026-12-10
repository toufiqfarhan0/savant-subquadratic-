import { NextResponse } from 'next/server';
import { getSubqConfig } from '@/lib/subq-client';

export const dynamic = 'force-dynamic';

export async function GET() {
  const config = getSubqConfig();
  return NextResponse.json({
    ok: true,
    subqConfigured: Boolean(config),
    liveOnly: true,
    defaultModels: {
      savant: 'subq-savant-1.4',
      snap: 'subq-snap-1.3',
    },
  });
}
