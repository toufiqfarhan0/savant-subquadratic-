import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as getHealth } from '@/app/api/health/route';
import { GET as getPresets } from '@/app/api/presets/route';
import { POST as postTrace } from '@/app/api/trace/route';
import { POST as postFollowUp } from '@/app/api/followup/route';
import { INCIDENT_PRESETS } from '@/data/presets';
import { isFollowUpAnswer, isTraceRunResult, readJsonResponseSafe } from '@/lib/client-validators';

function makeJsonReq(url: string, body: unknown): NextRequest {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('Next.js API Route Contracts & Guards (ECC TDD)', () => {
  it('GET /api/health returns service metadata without exposing secrets', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.ok).toBe(true);
    expect(typeof json.subqConfigured).toBe('boolean');
    expect(JSON.stringify(json)).not.toContain('sk-');
  });

  it('GET /api/presets lists all 3 curated incident presets cleanly', async () => {
    const res = await getPresets();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { presets: Array<{ id: string; commitsCount: number }> };
    expect(Array.isArray(json.presets)).toBe(true);
    expect(json.presets.length).toBe(INCIDENT_PRESETS.length);
    for (const preset of json.presets) {
      expect(preset.commitsCount).toBeGreaterThanOrEqual(25);
    }
  });

  it('POST /api/trace rejects invalid JSON, non-object bodies, and unknown presets', async () => {
    const badJsonRes = await postTrace(makeJsonReq('http://localhost/api/trace', '{broken'));
    expect(badJsonRes.status).toBe(400);

    const arrayBodyRes = await postTrace(makeJsonReq('http://localhost/api/trace', [1, 2, 3]));
    expect(arrayBodyRes.status).toBe(400);

    const missingPresetRes = await postTrace(
      makeJsonReq('http://localhost/api/trace', {
        mode: 'preset',
        presetId: 'does-not-exist',
        demoOnly: true,
      }),
    );
    expect(missingPresetRes.status).toBe(404);
  });

  it('POST /api/trace returns valid TraceRunResult in replay mode for every preset', async () => {
    for (const preset of INCIDENT_PRESETS) {
      const res = await postTrace(
        makeJsonReq('http://localhost/api/trace', {
          mode: 'preset',
          presetId: preset.id,
          demoOnly: true,
          reasoningEffort: 'low',
        }),
      );
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(isTraceRunResult(data)).toBe(true);
      if (isTraceRunResult(data)) {
        expect(data.mode).toBe('cached-replay');
        expect(data.presetId).toBe(preset.id);
        expect(data.analysis.causalChain.length).toBeGreaterThanOrEqual(3);
        expect(data.ragBaseline.recall).toBeLessThan(1);
      }
    }
  });

  it('POST /api/trace enforces custom GitHub validation and offline guard', async () => {
    const res = await postTrace(
      makeJsonReq('http://localhost/api/trace', {
        mode: 'github',
        githubRepo: 'invalid repo format!!',
        stackTrace: 'Error: test trace',
        demoOnly: true,
      }),
    );
    expect(res.status).toBe(400);
  });

  it('POST /api/followup validates inputs and chains deterministic replay follow-ups', async () => {
    const badJsonRes = await postFollowUp(makeJsonReq('http://localhost/api/followup', 'not-json'));
    expect(badJsonRes.status).toBe(400);

    const missingFieldsRes = await postFollowUp(
      makeJsonReq('http://localhost/api/followup', { previousResponseId: '', question: '' }),
    );
    expect(missingFieldsRes.status).toBe(400);

    const replayRes = await postFollowUp(
      makeJsonReq('http://localhost/api/followup', {
        previousResponseId: 'replay_stripe-webhook-pool-deadlock',
        question: 'Which other files violate this invariant?',
      }),
    );
    expect(replayRes.status).toBe(200);
    const followUp = await replayRes.json();
    expect(isFollowUpAnswer(followUp)).toBe(true);
    if (isFollowUpAnswer(followUp)) {
      expect(followUp.mode).toBe('cached-replay');
      expect(followUp.previousResponseId).toBe('replay_stripe-webhook-pool-deadlock');
    }
  });

  it('readJsonResponseSafe handles HTML/non-JSON server errors gracefully', async () => {
    const htmlErrRes = new Response('<html>502 Bad Gateway</html>', { status: 502 });
    const parsedHtml = await readJsonResponseSafe(htmlErrRes);
    expect(parsedHtml.ok).toBe(false);
    if (!parsedHtml.ok) {
      expect(parsedHtml.error).toContain('non-JSON');
    }

    const jsonErrRes = new Response(JSON.stringify({ error: 'Upstream timeout' }), { status: 502 });
    const parsedJsonErr = await readJsonResponseSafe(jsonErrRes);
    expect(parsedJsonErr.ok).toBe(false);
    if (!parsedJsonErr.ok) {
      expect(parsedJsonErr.error).toBe('Upstream timeout');
    }
  });
});

