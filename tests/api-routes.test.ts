import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('Next.js Live-Only API Contracts & Guards (ECC TDD)', () => {
  const originalSubqKey = process.env.SUBQ_API_KEY;

  beforeEach(() => {
    process.env.SUBQ_API_KEY = 'sk-test-live-contract';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalSubqKey === undefined) {
      delete process.env.SUBQ_API_KEY;
    } else {
      process.env.SUBQ_API_KEY = originalSubqKey;
    }
  });

  it('GET /api/health reports liveOnly mode without exposing secrets', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.ok).toBe(true);
    expect(json.liveOnly).toBe(true);
    expect(json.subqConfigured).toBe(true);
    expect(JSON.stringify(json)).not.toContain('sk-');

    process.env.SUBQ_API_KEY = 'sk-proj-your-subq-api-key-here';
    const placeholderRes = await getHealth();
    expect(placeholderRes.status).toBe(200);
    const placeholderJson = (await placeholderRes.json()) as Record<string, unknown>;
    expect(placeholderJson.subqConfigured).toBe(false);
  });

  it('GET /api/presets lists all 3 benchmark incident repositories cleanly', async () => {
    const res = await getPresets();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { presets: Array<{ id: string; commitsCount: number }> };
    expect(Array.isArray(json.presets)).toBe(true);
    expect(json.presets.length).toBe(INCIDENT_PRESETS.length);
    for (const preset of json.presets) {
      expect(preset.commitsCount).toBeGreaterThanOrEqual(25);
    }
  });

  it('POST /api/trace rejects invalid JSON, demoOnly replay flag, invalid fields, and missing API key', async () => {
    const badJsonRes = await postTrace(makeJsonReq('http://localhost/api/trace', '{broken'));
    expect(badJsonRes.status).toBe(400);

    const demoFlagRes = await postTrace(
      makeJsonReq('http://localhost/api/trace', {
        mode: 'preset',
        presetId: INCIDENT_PRESETS[0]!.id,
        demoOnly: true,
      }),
    );
    expect(demoFlagRes.status).toBe(400);

    const badEffortRes = await postTrace(
      makeJsonReq('http://localhost/api/trace', {
        mode: 'preset',
        presetId: INCIDENT_PRESETS[0]!.id,
        reasoningEffort: 'extreme',
      }),
    );
    expect(badEffortRes.status).toBe(400);

    const missingPresetRes = await postTrace(
      makeJsonReq('http://localhost/api/trace', {
        mode: 'preset',
        presetId: 'does-not-exist',
      }),
    );
    expect(missingPresetRes.status).toBe(404);

    delete process.env.SUBQ_API_KEY;
    const offlineRes = await postTrace(
      makeJsonReq('http://localhost/api/trace', {
        mode: 'preset',
        presetId: INCIDENT_PRESETS[0]!.id,
      }),
    );
    expect(offlineRes.status).toBe(503);
  });

  it('POST /api/trace executes live SubQ Snap + Savant flow and rejects upstream errors', async () => {
    const validSavantJson = JSON.stringify({
      incidentTitle: 'Live pool leak trace',
      rootCauseSummary: 'Three commits broke cleanup guard.',
      confidence: 0.94,
      invariantBroken: 'Release every acquired pool lease.',
      causalChain: [
        {
          step: 1,
          sha: '9a41c02',
          dateIso: '2026-09-18T11:14:00Z',
          author: 'm.chen',
          title: 'Disabled watchdog',
          file: 'src/config/runtime-flags.ts',
          roleInChain: 'origin',
          mechanism: 'Disabled strictCleanupGuard.',
          whyRagMissed: 'No error keyword match.',
          snapSuspicion: 0.9,
        },
        {
          step: 2,
          sha: 'f30d98a',
          dateIso: '2026-12-03T20:05:00Z',
          author: 's.kim',
          title: 'Early return before finally',
          file: 'src/webhooks/dispatcher.ts',
          roleInChain: 'trigger',
          mechanism: 'Early return leaks connection.',
          whyRagMissed: 'Triggered by origin config.',
          snapSuspicion: 0.96,
        },
      ],
      patch: {
        targetFile: 'src/webhooks/dispatcher.ts',
        unifiedDiff: '--- a/src/webhooks/dispatcher.ts\n+++ b/src/webhooks/dispatcher.ts\n+try {} finally {}',
        regressionTest: 'it("releases pool lease", () => {})',
        explanation: 'Move acquire inside try/finally.',
      },
      ragFailureDiagnosis: 'BM25 missed 9a41c02.',
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.endsWith('/systemone')) {
        return new Response(
          JSON.stringify({ answers: { contributed_to_incident: { noul: 0.85 } } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/responses')) {
        return new Response(
          JSON.stringify({
            id: 'resp_live_9876',
            status: 'completed',
            conversation: { id: 'conv_live_1' },
            output: [{ type: 'message', content: [{ type: 'output_text', text: validSavantJson }] }],
            usage: {
              input_tokens: 3400,
              output_tokens: 420,
              total_tokens: 3820,
              input_tokens_details: { cached_tokens: 0 },
              output_tokens_details: { reasoning_tokens: 180 },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('Not found', { status: 404 });
    });

    const liveRes = await postTrace(
      makeJsonReq('http://localhost/api/trace', {
        mode: 'preset',
        presetId: INCIDENT_PRESETS[0]!.id,
        reasoningEffort: 'low',
      }),
    );
    expect(liveRes.status).toBe(200);
    const data = await liveRes.json();
    expect(isTraceRunResult(data)).toBe(true);
    if (isTraceRunResult(data)) {
      expect(data.mode).toBe('live-subq');
      expect(data.responseId).toBe('resp_live_9876');
      expect(data.usage.inputTokens).toBe(3400);
    }

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Unauthorized', { status: 401 }),
    );
    const authFailRes = await postTrace(
      makeJsonReq('http://localhost/api/trace', {
        mode: 'preset',
        presetId: INCIDENT_PRESETS[0]!.id,
      }),
    );
    expect(authFailRes.status).toBe(502);
  });

  it('POST /api/followup rejects replay IDs and forwards live follow-up queries', async () => {
    const replayRes = await postFollowUp(
      makeJsonReq('http://localhost/api/followup', {
        previousResponseId: 'replay_stripe-webhook-pool-deadlock',
        question: 'Which other files violate this invariant?',
      }),
    );
    expect(replayRes.status).toBe(400);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'resp_live_followup_2',
          status: 'completed',
          output: [
            {
              type: 'message',
              content: [{ type: 'output_text', text: 'Inspect **dispatcher.ts** line 94.' }],
            },
          ],
          usage: {
            input_tokens: 4100,
            output_tokens: 90,
            total_tokens: 4190,
            input_tokens_details: { cached_tokens: 3400 },
            output_tokens_details: { reasoning_tokens: 20 },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const liveFollow = await postFollowUp(
      makeJsonReq('http://localhost/api/followup', {
        previousResponseId: 'resp_live_9876',
        question: 'Which line acquires the lease?',
      }),
    );
    expect(liveFollow.status).toBe(200);
    const json = await liveFollow.json();
    expect(isFollowUpAnswer(json)).toBe(true);
    if (isFollowUpAnswer(json)) {
      expect(json.mode).toBe('live-subq');
      expect(json.previousResponseId).toBe('resp_live_9876');
      expect(json.usage.cachedTokens).toBe(3400);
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

    process.env.SUBQ_API_KEY = 'sk-test-live-contract';
    const oversizedTrace = await postTrace(
      makeJsonReq('http://localhost/api/trace', {
        mode: 'github',
        githubRepo: 'vercel/swr',
        stackTrace: 'X'.repeat(32_005),
      }),
    );
    expect(oversizedTrace.status).toBe(400);

    const invalidFollowId = await postFollowUp(
      makeJsonReq('http://localhost/api/followup', {
        previousResponseId: 'bad id with spaces;drop',
        question: 'Explain why?',
      }),
    );
    expect(invalidFollowId.status).toBe(400);
  });
});
