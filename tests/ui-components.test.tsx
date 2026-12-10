// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { domMax, LazyMotion } from 'motion/react';
import { CausalTimelineSvg } from '@/components/CausalTimelineSvg';
import { ChronoTraceApp } from '@/components/ChronoTraceApp';
import { FixAndFollowUpPanel } from '@/components/FixAndFollowUpPanel';
import { TargetDeck, type PresetSummary } from '@/components/TargetDeck';
import { INCIDENT_PRESETS } from '@/data/presets';
import type { LiveBenchmarkSpec } from '@/lib/preset-view-data';
import type { CausalNode, SnapCommitScore, TracePatch } from '@/types/chronotrace';

function stubMatchMedia() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
}

beforeEach(() => {
  stubMatchMedia();
});

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const PRESETS: PresetSummary[] = INCIDENT_PRESETS.map((p) => ({
  id: p.id,
  repoName: p.repoName,
  branch: p.branch,
  title: p.title,
  summary: p.summary,
  stackTrace: p.stackTrace,
  filesCount: p.files.length,
  commitsCount: p.commits.length,
  culpritCount: p.knownCulpritShas?.length ?? 0,
  estimatedTokens: 2500,
}));

const FIXTURE_CHAIN: CausalNode[] = [
  {
    step: 1,
    sha: '9a41c02',
    dateIso: '2026-09-18T11:14:00Z',
    author: 'm.chen',
    title: 'Disabled watchdog lease reaper',
    file: 'src/config/runtime-flags.ts',
    roleInChain: 'origin',
    mechanism: 'Disabled strictCleanupGuard.',
    whyRagMissed: 'No error keyword match.',
    snapSuspicion: 0.89,
  },
  {
    step: 2,
    sha: 'b72e118',
    dateIso: '2026-10-29T16:40:00Z',
    author: 'r.patel',
    title: 'Raised queue burst fanout above pool max',
    file: 'src/webhooks/retry-worker.ts',
    roleInChain: 'amplifier',
    mechanism: 'Raised MAX_BURST_FANOUT to 24.',
    whyRagMissed: 'Different identifier from trace.',
    snapSuspicion: 0.78,
  },
];

const FIXTURE_SNAP: SnapCommitScore[] = [
  { sha: '9a41c02', suspicion: 0.89, rationale: 'Flag off' },
  { sha: 'b72e118', suspicion: 0.78, rationale: 'Fanout raised' },
];

const FIXTURE_PATCH: TracePatch = {
  targetFile: 'src/webhooks/dispatcher.ts',
  unifiedDiff: '--- a/src/webhooks/dispatcher.ts\n+++ b/src/webhooks/dispatcher.ts\n+if (seen) return;',
  regressionTest: 'it("does not leak leases", () => {});',
  explanation: 'Check idempotency before acquiring lease.',
};

const FIXTURE_SPECS: LiveBenchmarkSpec[] = PRESETS.map((p) => ({
  id: p.id,
  repoName: p.repoName,
  branch: p.branch,
  title: p.title,
  summary: p.summary,
  stackTrace: p.stackTrace,
  filesCount: p.filesCount,
  commitsCount: p.commitsCount,
  estimatedTokens: 2500,
  maxTokens: 3_500_000,
  commitsPreview: [{ sha: '9a41c02', title: 'Test commit', dateIso: '2026-10-01T00:00:00Z', author: 'm.chen' }],
  ragBaseline: {
    topK: 5,
    totalChunks: 20,
    matches: [],
    foundCulpritShas: [],
    missedCulpritShas: ['9a41c02'],
    recall: 0.33,
    explanation: 'BM25 missed config shift.',
  },
  liveResult: null,
}));

function wrapMotion(node: React.ReactElement) {
  return React.createElement(LazyMotion, { features: domMax, strict: true }, node);
}

describe('ChronoTrace UI Live-Only Behavior & Accessibility Tests', () => {
  it('TargetDeck switches presets and validates public GitHub fields cleanly', async () => {
    const user = userEvent.setup();
    const onSelectPreset = vi.fn();
    const onChangeSourceMode = vi.fn();
    const onRunTrace = vi.fn();

    const { rerender } = render(
      wrapMotion(
        React.createElement(TargetDeck, {
          presets: PRESETS,
          sourceMode: 'preset',
          onChangeSourceMode,
          selectedPresetId: PRESETS[0]!.id,
          onSelectPreset,
          githubRepo: '',
          onChangeGithubRepo: vi.fn(),
          customStackTrace: '',
          onChangeCustomStackTrace: vi.fn(),
          reasoningEffort: 'low',
          onChangeReasoningEffort: vi.fn(),
          isRunning: false,
          onRunTrace,
        }),
      ),
    );

    const secondOption = screen.getByRole('option', { name: new RegExp(PRESETS[1]!.repoName) });
    await user.click(secondOption);
    expect(onSelectPreset).toHaveBeenCalledWith(PRESETS[1]!.id);

    const githubTab = screen.getByRole('tab', { name: /Public GitHub/i });
    await user.click(githubTab);
    expect(onChangeSourceMode).toHaveBeenCalledWith('github');

    rerender(
      wrapMotion(
        React.createElement(TargetDeck, {
          presets: PRESETS,
          sourceMode: 'github',
          onChangeSourceMode,
          selectedPresetId: PRESETS[0]!.id,
          onSelectPreset,
          githubRepo: '',
          onChangeGithubRepo: vi.fn(),
          customStackTrace: '',
          onChangeCustomStackTrace: vi.fn(),
          reasoningEffort: 'low',
          onChangeReasoningEffort: vi.fn(),
          isRunning: false,
          onRunTrace,
        }),
      ),
    );

    const repoInput = screen.getByLabelText(/Public GitHub repository/i);
    expect(repoInput.getAttribute('id')).toBe('github-repo-input');
    expect(repoInput.getAttribute('name')).toBe('githubRepo');

    // Empty submit triggers accessible inline error without calling onRunTrace
    await user.click(screen.getByRole('button', { name: /Ingest and trace/i }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(onRunTrace).not.toHaveBeenCalled();
  });

  it('CausalTimelineSvg exposes step buttons and updates detail panel on click', async () => {
    const user = userEvent.setup();

    render(
      wrapMotion(
        React.createElement(CausalTimelineSvg, {
          chain: FIXTURE_CHAIN,
          snapScores: FIXTURE_SNAP,
          invariantBroken: 'Every lease must be released.',
          rootCauseSummary: 'Two commits interacted to leak leases.',
        }),
      ),
    );

    const step2Btn = screen.getByRole('button', {
      name: /Inspect causal step 2/i,
    });
    await user.click(step2Btn);
    expect(await screen.findByText(/Raised queue burst fanout/i)).toBeTruthy();
    expect(
      screen.getByText((_, el) => el?.tagName === 'SPAN' && /Step 2:\s*b72e118/i.test(el.textContent ?? '')),
    ).toBeTruthy();
  });

  it('FixAndFollowUpPanel renders colorized diff lines and sanitizes live follow-up markdown', async () => {
    const user = userEvent.setup();

    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          mode: 'live-subq',
          responseId: 'resp_live_999',
          previousResponseId: 'resp_live_001',
          answer:
            'Check **dispatcher.ts** and ```ts\nconst ok = true;\n``` then `pool.ts`. Ignore <script>alert(1)</script> tags.',
          usage: {
            inputTokens: 120,
            cachedTokens: 3200,
            outputTokens: 60,
            reasoningTokens: 10,
            totalTokens: 3390,
            latencyMs: 410,
            estimatedCostUsd: 0.0002,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      wrapMotion(
        React.createElement(FixAndFollowUpPanel, {
          patch: FIXTURE_PATCH,
          responseId: 'resp_live_001',
        }),
      ),
    );

    expect(screen.getByRole('region', { name: /Unified diff patch/i })).toBeTruthy();

    const followUpInput = screen.getByLabelText(/Follow-up question about this causal trace/i);
    expect(followUpInput.getAttribute('id')).toBe('followup-question-input');
    expect(followUpInput.getAttribute('name')).toBe('followupQuestion');

    await user.type(followUpInput, 'What else can leak?');
    await user.click(screen.getByRole('button', { name: /^Ask$/i }));

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const strongEl = await screen.findByText('dispatcher.ts');
    expect(strongEl.tagName).toBe('STRONG');
    const codeEl = screen.getByText('pool.ts');
    expect(codeEl.tagName).toBe('CODE');
    expect(document.querySelector('script')).toBeNull();
  });

  it('ChronoTraceApp renders honest unrun state without Cached toggle and surfaces live errors', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Upstream timeout from SubQ' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      React.createElement(ChronoTraceApp, {
        presets: PRESETS,
        specs: FIXTURE_SPECS,
        initialPresetId: PRESETS[0]!.id,
        initialResult: null,
        subqOnline: true,
      }),
    );

    expect(screen.queryByRole('radio', { name: /Cached/i })).toBeNull();
    expect(screen.getByText(/Not executed yet/i)).toBeTruthy();

    const runBtn = screen.getByRole('button', { name: /Run live causal trace/i });
    await user.click(runBtn);

    const alertEl = await screen.findByRole('alert');
    expect(alertEl.textContent).toContain('Trace failed: Upstream timeout from SubQ');
  });
});
