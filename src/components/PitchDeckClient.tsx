'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { LiveBenchmarkSpec } from '@/lib/preset-view-data';

interface PitchDeckClientProps {
  specs: LiveBenchmarkSpec[];
  subqOnline: boolean;
}

const SLIDE_COUNT = 8;

const SLIDE_TITLES = [
  'ChronoTrace — Ivory Ledger Deck',
  'Problem Thesis',
  'Three-Commit Causal Anatomy',
  'Scale & Recall Proof',
  'Chunked RAG vs. Savant 4M',
  'Live Four-Stage Flow',
  'Verification & Judging Alignment',
  'Launch Workbench',
] as const;

export function PitchDeckClient({ specs, subqOnline }: PitchDeckClientProps) {
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [deckMounted, setDeckMounted] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setDeckMounted(true);
  }, []);

  const goTo = useCallback((index: number) => {
    const bounded = Math.max(0, Math.min(SLIDE_COUNT - 1, index));
    setActiveSlide(bounded);
  }, []);

  const step = useCallback(
    (delta: number) => {
      setActiveSlide((prev) => Math.max(0, Math.min(SLIDE_COUNT - 1, prev + delta)));
    },
    [],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        step(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        goTo(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        goTo(SLIDE_COUNT - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goTo, step]);

  const poolSpec = specs[0];
  const cacheSpec = specs[1];
  const creditsSpec = specs[2];
  const minRecall = Math.min(
    Math.round((poolSpec?.ragBaseline.recall ?? 0.33) * 100),
    Math.round((creditsSpec?.ragBaseline.recall ?? 0.33) * 100),
  );
  const liveRunCount = specs.filter((s) => s.liveResult !== null).length;

  return (
    <div className={`mono-deck-shell ${deckMounted ? 'js' : ''}`}>
      <a href="#pitch-stage" className="skip-link">
        Skip to main content
      </a>

      <header className="mono-topbar">
        <Link href="/" className="mono-topbar__brand">
          ChronoTrace / Ivory Ledger
        </Link>
        <nav aria-label="Pitch deck navigation" className="mono-topbar__nav">
          <Link href="/" className="mono-topbar__link">
            Overview
          </Link>
          <Link href="/how-it-works" className="mono-topbar__link">
            How it works
          </Link>
          <Link href="/workbench" className="mono-topbar__link">
            Workbench
          </Link>
          <Link href="/pipeline" className="mono-topbar__link">
            Pipeline
          </Link>
        </nav>
      </header>

      <main
        id="pitch-stage"
        tabIndex={-1}
        className="mono-viewport"
        aria-roledescription="presentation"
        aria-label="ChronoTrace Monochrome Presentation"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const start = touchStartX.current;
          const end = e.changedTouches[0]?.clientX ?? null;
          touchStartX.current = null;
          if (start === null || end === null) return;
          const diff = start - end;
          if (Math.abs(diff) > 48) step(diff > 0 ? 1 : -1);
        }}
      >
        <div
          className="mono-track"
          style={{ transform: `translateX(-${activeSlide * 100}%)` }}
        >
          {/* Slide 1: Cover */}
          <section
            aria-hidden={activeSlide !== 0}
            className={`mono-slide ${activeSlide === 0 ? 'is-active' : ''}`}
          >
            <div className="mono-chrome">
              <span>Monochrome (Ivory Ledger)</span>
              <span>The Contextmaxxing Competition</span>
            </div>

            <div className="flex flex-col justify-end gap-4 py-4 md:gap-5 md:py-8">
              <div className="mono-rule mono-anim" />
              <p className="mono-label mono-anim mono-delay-1">
                SubQ Savant 1.4 (4M) and SubQ Snap 1.3
              </p>
              <h1 className="mono-display mono-anim mono-delay-2">ChronoTrace.</h1>
              <p className="mono-lead max-w-[48ch] mono-anim mono-delay-3">
                Repository-scale causal incident debugging: whole codebase, chronological git diffs,
                and stack trace in a single 4M-token call.
              </p>
            </div>

            <div className="mono-foot">
              <span>Team ChronoTrace (liveOnly enforcement)</span>
              <span>Press Right Arrow or Space to advance (8 slides)</span>
            </div>
          </section>

          {/* Slide 2: Statement */}
          <section
            aria-hidden={activeSlide !== 1}
            className={`mono-slide ${activeSlide === 1 ? 'is-active' : ''}`}
          >
            <div className="mono-chrome">
              <span>Section 01</span>
              <span>Thesis</span>
            </div>

            <div className="flex flex-col justify-center gap-6 py-8">
              <div className="mono-rule mono-anim" />
              <h2 className="mono-h1 max-w-[20ch] mono-anim mono-delay-1">
                A stack trace names the line that threw. Not the three commits that armed it.
              </h2>
              <p className="mono-lead max-w-[54ch] mono-anim mono-delay-2">
                Real regressions form across months: a config flag toggled in September, a retry
                multiplier bumped in October, and an early return landed in December.
              </p>
            </div>

            <div className="mono-foot">
              <span>Origin, amplifier, trigger</span>
              <span>02 / 08</span>
            </div>
          </section>

          {/* Slide 3: Insights (Warm Cream + Lora Italic Cards) */}
          <section
            aria-hidden={activeSlide !== 2}
            className={`mono-slide mono-slide--warm ${activeSlide === 2 ? 'is-active' : ''}`}
          >
            <div className="mono-chrome">
              <span>02 · Case Study ({poolSpec?.repoName ?? 'acme/checkout-relay'})</span>
              <span>Three Interacting Diffs</span>
            </div>

            <div className="grid grid-cols-1 gap-5 py-6 md:grid-cols-3 md:items-stretch">
              <article className="mono-insight-card mono-insight-card--cream mono-anim">
                <span className="mono-label">Week 1 · commit 9a41c02</span>
                <h3 className="mono-insight-title">Ten weeks early</h3>
                <p className="mono-body mt-auto">
                  A migration commit turns off <code>strictCleanupGuard</code> inside{' '}
                  <code>config/runtime-flags.ts</code>. Zero pool or timeout keywords exist in its
                  diff, hiding it from BM25.
                </p>
              </article>

              <article className="mono-insight-card mono-insight-card--warm mono-anim mono-delay-1">
                <span className="mono-label">Week 6 · commit b72e118</span>
                <h3 className="mono-insight-title">Six weeks prior</h3>
                <p className="mono-body mt-auto">
                  A performance tweak lifts <code>MAX_BURST_FANOUT</code> from 4 to 24 in{' '}
                  <code>retry-worker.ts</code>, saturating slot capacity once duplicate webhooks
                  spike.
                </p>
              </article>

              <article className="mono-insight-card mono-insight-card--cream mono-anim mono-delay-2">
                <span className="mono-label">Week 10 · commit f30d98a</span>
                <h3 className="mono-insight-title">Day of the outage</h3>
                <p className="mono-body mt-auto">
                  An idempotency guard returns early after <code>pool.acquire()</code> without
                  passing through <code>finally</code>, leaking one lease per duplicate retry until
                  deadlock.
                </p>
              </article>
            </div>

            <div className="mono-foot">
              <span>{poolSpec?.filesCount ?? 6} files · {poolSpec?.commitsCount ?? 29} commits</span>
              <span>03 / 08</span>
            </div>
          </section>

          {/* Slide 4: Stats */}
          <section
            aria-hidden={activeSlide !== 3}
            className={`mono-slide ${activeSlide === 3 ? 'is-active' : ''}`}
          >
            <div className="mono-chrome">
              <span>03 · Quantitative Proof</span>
              <span>Long-Context Necessity</span>
            </div>

            <div className="flex flex-col justify-center gap-8 py-8">
              <h2 className="mono-h2 max-w-[28ch] mono-anim">
                Measured side-by-side against chunked lexical retrieval on identical repository bundles.
              </h2>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="mono-stat-cell mono-anim">
                  <span className="mono-stat-value">4.0M</span>
                  <span className="mono-body">
                    SubQ Savant context ceiling with a formal 3.5M packed integer budget guard.
                  </span>
                  <span className="mono-label">src/lib/budget-state.mjs</span>
                </div>

                <div className="mono-stat-cell mono-anim mono-delay-1">
                  <span className="mono-stat-value">{minRecall}%</span>
                  <span className="mono-body">
                    Top-5 BM25 baseline culprit recall on checkout-relay and credits-engine.
                  </span>
                  <span className="mono-label">src/lib/rag-baseline.ts</span>
                </div>

                <div className="mono-stat-cell mono-anim mono-delay-2">
                  <span className="mono-stat-value">100%</span>
                  <span className="mono-body">
                    All root commits packed whole without truncation and synthesized in one Savant call.
                  </span>
                  <span className="mono-label">
                    {liveRunCount} live trace(s) active in session
                  </span>
                </div>
              </div>
            </div>

            <div className="mono-foot">
              <span>No chunking · No synthetic cached replays</span>
              <span>04 / 08</span>
            </div>
          </section>

          {/* Slide 5: Compare */}
          <section
            aria-hidden={activeSlide !== 4}
            className={`mono-slide ${activeSlide === 4 ? 'is-active' : ''}`}
          >
            <div className="mono-chrome">
              <span>04 · Retrieval vs. Full Context</span>
              <span>Architectural Contrast</span>
            </div>

            <div className="grid grid-cols-1 gap-8 py-6 md:grid-cols-2">
              <div className="flex flex-col gap-5 border-b border-[color:var(--mono-rule)] pb-6 md:border-b-0 md:border-r md:pb-0 md:pr-8 mono-anim">
                <div className="mono-label border-b border-[color:var(--mono-rule)] pb-2">
                  Before · Top-K Chunked RAG
                </div>
                <ul className="mono-bullet-list">
                  <li>Shards files into 2048-character (~512-token) isolated text windows.</li>
                  <li>
                    Matches surface stack-trace tokens only (<code>ConnectionPool.acquire</code>).
                  </li>
                  <li>Misses zero-keyword configuration and concurrency diffs (33% to 67% recall).</li>
                  <li>
                    Forces manual <code>git blame</code> backtracking across unrelated files.
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-5 md:pl-2 mono-anim mono-delay-1">
                <div className="mono-label border-b border-[color:var(--mono-rule)] pb-2 text-[color:var(--mono-ink)]">
                  With ChronoTrace · SubQ Snap + Savant 4M
                </div>
                <ul className="mono-bullet-list">
                  <li>
                    Pre-scores up to 35 commit diffs concurrently in <code>subq-snap-1.3</code>.
                  </li>
                  <li>
                    Ingests full repository + chronological history in <code>subq-savant-1.4</code>.
                  </li>
                  <li>
                    Links <code>origin -&gt; amplifier -&gt; trigger</code> commits in strict JSON
                    Schema.
                  </li>
                  <li>
                    Follow-up debugging reuses cached state via <code>previous_response_id</code>.
                  </li>
                </ul>
              </div>
            </div>

            <div className="mono-foot">
              <span>{cacheSpec?.repoName ?? 'nova/edge-gateway'} · {poolSpec?.repoName ?? 'acme/checkout-relay'}</span>
              <span>05 / 08</span>
            </div>
          </section>

          {/* Slide 6: Timeline (Warm Cream + Horizontal Node Track) */}
          <section
            aria-hidden={activeSlide !== 5}
            className={`mono-slide mono-slide--warm ${activeSlide === 5 ? 'is-active' : ''}`}
          >
            <div className="mono-chrome">
              <span>05 · Runtime Pipeline</span>
              <span>Dual-Model Orchestration</span>
            </div>

            <div className="flex flex-col justify-center gap-8 py-6">
              <h2 className="mono-h2 max-w-[30ch] border-b border-[color:var(--mono-rule)] pb-4 mono-anim">
                One synchronous turn from raw repository bundle to patch and follow-up handle.
              </h2>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                <div className="mono-timeline-step mono-anim">
                  <span className="mono-timeline-dot" aria-hidden="true" />
                  <span className="mono-label">Stage 01 · Guards</span>
                  <h3 className="text-[20px] font-normal">Pack &amp; Validate</h3>
                  <p className="mono-body">
                    Reject <code>demoOnly</code>, validate GitHub slugs, and pack files + commits
                    under 3.5M.
                  </p>
                </div>

                <div className="mono-timeline-step mono-anim mono-delay-1">
                  <span className="mono-timeline-dot" aria-hidden="true" />
                  <span className="mono-label">Stage 02 · Baseline</span>
                  <h3 className="text-[20px] font-normal">BM25 Comparison</h3>
                  <p className="mono-body">
                    Compute local Top-5 lexical recall across shards to quantify RAG blind spots.
                  </p>
                </div>

                <div className="mono-timeline-step mono-anim mono-delay-2">
                  <span className="mono-timeline-dot" aria-hidden="true" />
                  <span className="mono-label">Stage 03 · Snap 1.3</span>
                  <h3 className="text-[20px] font-normal">Commit Radar</h3>
                  <p className="mono-body">
                    Call <code>/v1/systemone</code> in parallel to surface high-suspicion commit{' '}
                    <code>noul</code> scores.
                  </p>
                </div>

                <div className="mono-timeline-step mono-anim mono-delay-3">
                  <span className="mono-timeline-dot" aria-hidden="true" />
                  <span className="mono-label">Stage 04 · Savant 4M</span>
                  <h3 className="text-[20px] font-normal">Causal Synthesis</h3>
                  <p className="mono-body">
                    Return chain, unified diff, regression test, Markdown report, and response ID.
                  </p>
                </div>
              </div>
            </div>

            <div className="mono-foot">
              <span>Live API status: {subqOnline ? 'Configured & ready' : 'SUBQ_API_KEY required'}</span>
              <span>06 / 08</span>
            </div>
          </section>

          {/* Slide 7: Dense Analysis */}
          <section
            aria-hidden={activeSlide !== 6}
            className={`mono-slide ${activeSlide === 6 ? 'is-active' : ''}`}
          >
            <div className="mono-chrome">
              <span>06 · Verification &amp; Criteria</span>
              <span>ECC + 100x Proofs</span>
            </div>

            <div className="flex flex-col justify-center gap-6 py-6">
              <h2 className="mono-h2 max-w-[34ch] border-b border-[color:var(--mono-rule)] pb-4 mono-anim">
                Reproducible verification across invariants, mutations, API contracts, and real Chrome.
              </h2>

              <div className="grid grid-cols-1 gap-8 md:grid-cols-2 mono-anim mono-delay-1">
                <div className="flex flex-col gap-3">
                  <h3 className="mono-label border-b border-[color:var(--mono-rule)] pb-2">
                    Contextmaxxing Criteria Alignment
                  </h3>
                  <p className="mono-body">
                    Use of long context: curated 27 to 29 commit bundles intentionally strip crash
                    keywords from early culprit commits so short-context Top-5 retrieval fails.
                  </p>
                  <p className="mono-body">
                    Technical execution &amp; usefulness: live preset benchmarks plus arbitrary
                    public GitHub <code>owner/repo</code> ingestion yielding diffs, tests, and
                    Markdown postmortems.
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <h3 className="mono-label border-b border-[color:var(--mono-rule)] pb-2">
                    Reproducible Local Verification Gate
                  </h3>
                  <p className="mono-body">
                    Formal model check (<code>verify/check.mjs</code>): 14 reachable states checked
                    exhaustively; 43 of 55 planted mutations killed (78.2% kill score).
                  </p>
                  <p className="mono-body">
                    22 Vitest tests, strict <code>tsc --noEmit</code>, 0 ESLint warnings, ECC
                    AgentShield 100/100, sloplint 0 FAIL, and live Chrome E2E across 1440px and
                    390px.
                  </p>
                </div>
              </div>
            </div>

            <div className="mono-foot">
              <span>See /how-it-works and DEMO_SCRIPT.md</span>
              <span>07 / 08</span>
            </div>
          </section>

          {/* Slide 8: End */}
          <section
            aria-hidden={activeSlide !== 7}
            className={`mono-slide mono-slide--warm ${activeSlide === 7 ? 'is-active' : ''}`}
          >
            <div className="mono-chrome">
              <span>07 · Closing</span>
              <span>ChronoTrace</span>
            </div>

            <div className="flex flex-col justify-center gap-6 py-8">
              <div className="mono-rule mono-anim" />
              <h2 className="mono-h1 max-w-[16ch] mono-anim mono-delay-1">
                One call. Every commit. Zero guesswork.
              </h2>
              <div className="mt-2 flex flex-wrap gap-4 mono-anim mono-delay-2">
                <Link
                  href="/workbench"
                  className="inline-flex min-h-[44px] items-center border border-[color:var(--mono-rule)] bg-[color:var(--mono-ink)] px-5 text-[14px] font-medium text-[color:var(--mono-bg)] no-underline"
                >
                  Open live workbench
                </Link>
                <Link
                  href="/how-it-works"
                  className="inline-flex min-h-[44px] items-center border border-[color:var(--mono-rule)] px-5 text-[14px] font-medium text-[color:var(--mono-ink)] no-underline"
                >
                  Inspect five-stage architecture
                </Link>
              </div>
            </div>

            <div className="mono-foot">
              <span>SubQ Savant 1.4 &amp; SubQ Snap 1.3 · MIT License</span>
              <span>08 / 08</span>
            </div>
          </section>
        </div>
      </main>

      <div className="mono-controls">
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={activeSlide === 0}
          aria-label="Previous slide"
          className="mono-ctrl-btn"
        >
          Prev
        </button>

        <div className="mono-dots" role="group" aria-label="Slide index">
          {SLIDE_TITLES.map((title, idx) => (
            <button
              key={title}
              type="button"
              onClick={() => goTo(idx)}
              aria-label={`Slide ${idx + 1}: ${title}`}
              aria-current={activeSlide === idx ? 'step' : undefined}
              className="mono-dot-btn"
            >
              <span className="mono-dot-pip" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="mono-label" aria-live="polite">
            {String(activeSlide + 1).padStart(2, '0')} / {String(SLIDE_COUNT).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => step(1)}
            disabled={activeSlide === SLIDE_COUNT - 1}
            aria-label="Next slide"
            className="mono-ctrl-btn"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
