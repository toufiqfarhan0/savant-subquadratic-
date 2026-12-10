/**
 * Strict Live-Only End-to-End Verification Suite for ChronoTrace (http://127.0.0.1:3000)
 * Verifies multi-page SSR (/, /workbench, /pipeline), circle white favicon, live-only API guards,
 * real SubQ Snap 1.3 + SubQ Savant 4M execution, and live chained previous_response_id follow-ups.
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
  console.log(`Running ChronoTrace Live-Only E2E suite against ${BASE_URL} ...`);

  // 1. Multi-page SSR & circle white SVG favicon checks
  const homeRes = await fetch(`${BASE_URL}/`);
  assert.equal(homeRes.status, 200, 'GET / should return 200');
  const html = await homeRes.text();
  assert.ok(html.includes('Find the commit behind the crash.'), 'SSR HTML should render Coral hero headline');
  assert.ok(html.includes('href="/workbench"'), 'Landing page should link to dedicated /workbench route');
  assert.ok(html.includes('href="/how-it-works"'), 'Landing page should link to /how-it-works route');
  assert.ok(html.includes('href="/pipeline"'), 'Landing page should link to /pipeline route');
  assert.ok(html.includes('Skip to main content'), 'SSR HTML should include WCAG skip link');
  assert.ok(!html.includes('animate-pulse'), 'SSR HTML must not contain animate-pulse slop');
  assert.ok(!html.includes('CACHED REPLAY'), 'SSR HTML must not contain stale CACHED REPLAY copy');
  assert.ok(!html.includes('sk-'), 'SSR HTML must never leak API keys');

  const howRes = await fetch(`${BASE_URL}/how-it-works`);
  assert.equal(howRes.status, 200, 'GET /how-it-works should return 200');
  const howHtml = await howRes.text();
  assert.ok(howHtml.includes('How one 4M-token pass replaces fragile retrieval.'), 'GET /how-it-works should render hero heading');
  assert.ok(howHtml.includes('inv:never-overflows'), 'GET /how-it-works should render formal invariant section');

  const pitchRes = await fetch(`${BASE_URL}/pitch`);
  assert.equal(pitchRes.status, 200, 'GET /pitch should return 200');
  const pitchHtml = await pitchRes.text();
  assert.ok(pitchHtml.includes('ChronoTrace.'), 'GET /pitch should render Monochrome cover title');
  assert.ok(pitchHtml.includes('Ivory Ledger'), 'GET /pitch should use Ivory Ledger Monochrome deck chrome');

  const workbenchRes = await fetch(`${BASE_URL}/workbench`);
  assert.equal(workbenchRes.status, 200, 'GET /workbench should return 200');
  const workbenchHtml = await workbenchRes.text();
  assert.ok(workbenchHtml.includes('Inspect repository'), 'GET /workbench should render workbench rail heading');
  assert.ok(!workbenchHtml.includes('Cached mode'), 'GET /workbench must not expose Cached mode toggle');
  assert.ok(!workbenchHtml.includes('CACHED REPLAY'), 'GET /workbench must not contain CACHED REPLAY copy');

  const pipelineRes = await fetch(`${BASE_URL}/pipeline`);
  assert.equal(pipelineRes.status, 200, 'GET /pipeline should return 200');
  const pipelineHtml = await pipelineRes.text();
  assert.ok(pipelineHtml.includes('Three-stage forensic flow'), 'GET /pipeline should render pipeline stages');
  assert.ok(pipelineHtml.includes('acme/checkout-relay'), 'GET /pipeline should list curated repositories');

  const iconRes = await fetch(`${BASE_URL}/icon.svg`);
  assert.equal(iconRes.status, 200, 'GET /icon.svg should return 200');
  const iconSvg = await iconRes.text();
  assert.ok(iconSvg.includes('<circle') && iconSvg.includes('#FFFFFF'), 'Favicon must be a white circle SVG');
  console.log('PASS  GET /, /how-it-works, /workbench, /pipeline, /pitch, and white-circle /icon.svg checks');

  // 2. /api/health (strict live-only requirement)
  const health = await fetchJson('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.ok, true);
  assert.equal(health.json.liveOnly, true, 'API must report liveOnly=true');
  assert.ok(health.json.subqConfigured, 'SUBQ_API_KEY must be configured for strict live E2E');
  console.log(`PASS  GET /api/health (subqConfigured=${health.json.subqConfigured}, liveOnly=${health.json.liveOnly})`);

  // 3. /api/presets
  const presets = await fetchJson('/api/presets');
  assert.equal(presets.status, 200);
  assert.equal(presets.json.presets.length, 3);
  console.log('PASS  GET /api/presets (3 curated repositories)');

  // 4. Live-only negative guards
  const rejectDemoOnly = await fetchJson('/api/trace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'preset',
      presetId: presets.json.presets[0].id,
      demoOnly: true,
    }),
  });
  assert.equal(rejectDemoOnly.status, 400, 'demoOnly=true must be rejected with 400');

  const badPreset = await fetchJson('/api/trace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'preset', presetId: 'missing-id' }),
  });
  assert.equal(badPreset.status, 404);

  const rejectReplayFollowup = await fetchJson('/api/followup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ previousResponseId: 'replay_test', question: 'Test?' }),
  });
  assert.equal(rejectReplayFollowup.status, 400, 'replay_* IDs must be rejected with 400');

  const badFollowup = await fetchJson('/api/followup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ previousResponseId: '', question: '' }),
  });
  assert.equal(badFollowup.status, 400);

  const badGithub = await fetchJson('/api/trace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'github',
      githubRepo: 'http://localhost:8080/internal',
      stackTrace: 'TypeError: cannot read property id of undefined',
    }),
  });
  assert.equal(badGithub.status, 400, 'Invalid non-GitHub URL must be rejected with 400');

  const shortTrace = await fetchJson('/api/trace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'github',
      githubRepo: 'vercel/swr',
      stackTrace: 'short',
    }),
  });
  assert.equal(shortTrace.status, 400, 'Too-short stackTrace in github mode must be rejected with 400');
  console.log('PASS  Live-only negative guards (400 demoOnly/replay_*/invalid github/short trace, 404 unknown preset)');

  // 5. Real Live SubQ Snap + Savant trace + live chained follow-up
  const t0 = Date.now();
  const targetPresetId = presets.json.presets[2].id;
  const liveTrace = await fetchJson('/api/trace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'preset',
      presetId: targetPresetId,
      reasoningEffort: 'low',
    }),
  });
  assert.equal(liveTrace.status, 200, `Live SubQ trace failed: ${JSON.stringify(liveTrace.json)}`);
  assert.equal(liveTrace.json.mode, 'live-subq');
  assert.equal(liveTrace.json.presetId, targetPresetId);
  assert.ok(
    typeof liveTrace.json.responseId === 'string' && !liveTrace.json.responseId.startsWith('replay_'),
    'Expected genuine SubQ live responseId',
  );
  assert.ok(liveTrace.json.usage.inputTokens > 0, 'Expected live inputTokens > 0');
  assert.ok(liveTrace.json.usage.outputTokens > 0, 'Expected live outputTokens > 0');
  assert.ok(liveTrace.json.usage.latencyMs > 0, 'Expected live latencyMs > 0');
  assert.ok(
    liveTrace.json.packedStats.estimatedTokens <= liveTrace.json.packedStats.maxTokens,
    'Packed tokens must remain within Savant budget',
  );
  assert.ok(
    liveTrace.json.snapScores.length > 0 &&
      liveTrace.json.snapScores.every((s) => s.suspicion >= 0 && s.suspicion <= 1),
    'Expected valid SubQ Snap suspicion scores in [0, 1]',
  );
  assert.ok(liveTrace.json.analysis.causalChain.length >= 2, 'Expected causal chain nodes');
  assert.ok(
    liveTrace.json.analysis.patch.unifiedDiff.length > 0 &&
      liveTrace.json.analysis.patch.regressionTest.length > 0,
    'Expected concrete fix patch and regression test',
  );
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
  assert.equal(liveFollowup.json.previousResponseId, liveTrace.json.responseId);
  assert.ok(
    liveFollowup.json.responseId !== liveTrace.json.responseId &&
      !liveFollowup.json.responseId.startsWith('replay_'),
    'Expected distinct live follow-up responseId',
  );
  assert.ok(liveFollowup.json.usage.inputTokens > 0 && liveFollowup.json.usage.outputTokens > 0);
  assert.ok(liveFollowup.json.answer.length > 20, 'Expected substantive followup answer');
  console.log(
    `PASS  LIVE SubQ follow-up chained via previous_response_id (cachedTokens=${liveFollowup.json.usage.cachedTokens})`,
  );

  // 6. Verify post-trace SSR reflects the newly recorded live run on /pipeline
  const pipelineAfter = await fetch(`${BASE_URL}/pipeline`);
  assert.equal(pipelineAfter.status, 200);
  const pipelineAfterHtml = await pipelineAfter.text();
  assert.ok(
    pipelineAfterHtml.includes('linked (') && pipelineAfterHtml.includes('View in workbench'),
    'Expected live run status persisted in SSR after /api/trace execution',
  );
  console.log('PASS  Post-trace SSR reflects recorded live trace metrics');

  console.log('ALL LIVE-ONLY E2E CHECKS PASSED');
}

run().catch((err) => {
  console.error('LIVE E2E FAILED:', err);
  process.exit(1);
});
