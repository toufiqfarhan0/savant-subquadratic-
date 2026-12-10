// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { domMax, LazyMotion } from 'motion/react';
import { CausalTimelineSvg } from '@/components/CausalTimelineSvg';
import { FixAndFollowUpPanel } from '@/components/FixAndFollowUpPanel';
import { TargetDeck, type PresetSummary } from '@/components/TargetDeck';
import { PRESET_REPLAYS } from '@/data/presets/replays';
import { INCIDENT_PRESETS } from '@/data/presets';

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

function wrapMotion(node: React.ReactElement) {
  return React.createElement(LazyMotion, { features: domMax, strict: true }, node);
}

describe('ChronoTrace UI Behavior & Accessibility Tests (ECC react-testing)', () => {
  it('TargetDeck switches presets and toggles accessible GitHub form controls', async () => {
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
          githubRepo: 'vercel/swr',
          onChangeGithubRepo: vi.fn(),
          customStackTrace: 'Error: test',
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
          githubRepo: 'vercel/swr',
          onChangeGithubRepo: vi.fn(),
          customStackTrace: 'Error: test',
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
  });

  it('CausalTimelineSvg exposes step buttons and updates detail panel on click', async () => {
    const user = userEvent.setup();
    const replay = PRESET_REPLAYS['stripe-webhook-pool-deadlock']!;

    render(
      wrapMotion(
        React.createElement(CausalTimelineSvg, {
          chain: replay.analysis.causalChain,
          snapScores: replay.snapScores,
          invariantBroken: replay.analysis.invariantBroken,
          rootCauseSummary: replay.analysis.rootCauseSummary,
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

  it('FixAndFollowUpPanel renders colorized diff lines and sanitizes follow-up markdown safely', async () => {
    const user = userEvent.setup();
    const replay = PRESET_REPLAYS['stripe-webhook-pool-deadlock']!;

    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          mode: 'live-subq',
          responseId: 'resp_test_999',
          previousResponseId: 'resp_001',
          answer: 'Check **dispatcher.ts** and `pool.ts`. Ignore <script>alert(1)</script> tags.',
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
          patch: replay.analysis.patch,
          responseId: 'resp_001',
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
});
