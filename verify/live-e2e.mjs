/**
 * Fresh Live E2E Verification Suite for ChronoTrace against running server (http://localhost:3000)
 * Exercises SSR HTML, /api/health, /api/presets, /api/trace (Replay + Live SubQ), /api/followup (Live chained),
 * and error validation guards. Never logs secrets.
 */

import assert from 'node:assert/strict';

const BASE_URL = process.env.CHRONOTRACE_URL || 'http://127.0.0.1:3000';

async function fetchJson(path, init) {
  const res = await fetch(`${BASE_URL}${path}`, init);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Non-JSON response from ${path} (${res.status}): ${text.slice(0, 200)}`);
  }
  return { status: res.status, json };
}

async function run() {
  console.log(`Running ChronoTrace Live E2E suite against ${BASE_URL} ...`);

  // 1. Multi-page SSR smoke check (/, /workbench, /pipeline)
  const homeRes = await fetch(`${BASE_URL}/`);
  assert.equal(homeRes.status, 200, 'GET / should return 200');
  const html = await homeRes.text();
  assert.ok(html.includes('Find the commit behind the crash.'), 'SSR HTML should render Coral hero headline');
  assert.ok(html.includes('href="/workbench"'), 'Landing page should link to dedicated /workbench route');
  assert.ok(html.includes('Skip to main content'), 'SSR HTML should include WCAG skip link');
  assert.ok(!html.includes('animate-pulse'), 'SSR HTML must not contain animate-pulse slop');
  assert.ok(!html.includes('sk-'), 'SSR HTML must never leak API keys');

  const workbenchRes = await fetch(`${BASE_URL}/workbench`);
  assert.equal(workbenchRes.status, 200, 'GET /workbench should return 200');
  const workbenchHtml = await workbenchRes.text();
  assert.ok(workbenchHtml.includes('Inspect repository'), 'GET /workbench should render workbench rail heading');

  const pipelineRes = await fetch(`${BASE_URL}/pipeline`);
  assert.equal(pipelineRes.status, 200, 'GET /pipeline should return 200');
  const pipelineHtml = await pipelineRes.text();
  assert.ok(pipelineHtml.includes('Three-stage forensic flow'), 'GET /pipeline should render pipeline stages');
  console.log('PASS  GET /, /workbench, /pipeline SSR + accessibility + secret checks');

  // 2. /api/health
  const health = await fetchJson('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.ok, true);
  assert.equal(typeof health.json.subqConfigured, 'boolean');
  console.log(`PASS  GET /api/health (subqConfigured=${health.json.subqConfigured})`);

  // 3. /api/presets
  const presets = await fetchJson('/api/presets');
  assert.equal(presets.status, 200);
  assert.equal(presets.json.presets.length, 3);
  console.log('PASS  GET /api/presets (3 curated presets)');

  // 4. Error handling guards
  const badPreset = await fetchJson('/api/trace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'preset', presetId: 'missing-id', demoOnly: true }),
  });
  assert.equal(badPreset.status, 404);

  const badFollowup = await fetchJson('/api/followup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ previousResponseId: '', question: '' }),
  });
  assert.equal(badFollowup.status, 400);
  console.log('PASS  Negative guards (404 unknown preset, 400 invalid followup)');

  // 5. All 3 presets in Replay mode
  for (const p of presets.json.presets) {
    const r = await fetchJson('/api/trace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'preset',
        presetId: p.id,
        demoOnly: true,
        reasoningEffort: 'low',
      }),
    });
    assert.equal(r.status, 200, `Replay trace failed for ${p.id}`);
    assert.equal(r.json.mode, 'cached-replay');
    assert.ok(r.json.analysis.causalChain.length >= 3, `Expected >=3 causal steps for ${p.id}`);
  }
  console.log('PASS  POST /api/trace cached-replay across all 3 presets');

  // 6. Live SubQ Snap + Savant execution on preset 3 (double-credit-refund-race) + live chained followup
  if (health.json.subqConfigured) {
    const t0 = Date.now();
    const targetPresetId = presets.json.presets[2].id;
    const liveTrace = await fetchJson('/api/trace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'preset',
        presetId: targetPresetId,
        demoOnly: false,
        reasoningEffort: 'low',
      }),
    });
    assert.equal(liveTrace.status, 200, `Live SubQ trace failed: ${JSON.stringify(liveTrace.json)}`);
    assert.equal(liveTrace.json.mode, 'live-subq');
    assert.ok(
      typeof liveTrace.json.responseId === 'string' && liveTrace.json.responseId.length > 5,
      'Expected non-empty live responseId',
    );
    assert.ok(liveTrace.json.usage.inputTokens > 0, 'Expected live inputTokens > 0');
    assert.ok(liveTrace.json.snapScores.length > 0, 'Expected SubQ Snap scores');
    assert.ok(liveTrace.json.analysis.causalChain.length >= 2, 'Expected causal chain nodes');
    console.log(
      `PASS  LIVE SubQ trace ${targetPresetId} (${((Date.now() - t0) / 1000).toFixed(1)}s, tokens=${liveTrace.json.usage.inputTokens}, cost=$${liveTrace.json.usage.estimatedCostUsd.toFixed(4)})`,
    );

    const liveFollowup = await fetchJson('/api/followup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        previousResponseId: liveTrace.json.responseId,
        question: 'Which file enforces ledger invariants and what single check prevents negative balance?',
      }),
    });
    assert.equal(
      liveFollowup.status,
      200,
      `Live followup failed: ${JSON.stringify(liveFollowup.json)}`,
    );
    assert.equal(liveFollowup.json.mode, 'live-subq');
    assert.ok(liveFollowup.json.answer.length > 20, 'Expected substantive followup answer');
    console.log(
      `PASS  LIVE SubQ follow-up chained via previous_response_id (cachedTokens=${liveFollowup.json.usage.cachedTokens})`,
    );
  } else {
    console.log('SKIP  Live SubQ assertions skipped (SUBQ_API_KEY not configured)');
  }

  console.log('ALL LIVE E2E CHECKS PASSED');
}

run().catch((err) => {
  console.error('LIVE E2E FAILED:', err);
  process.exit(1);
});
