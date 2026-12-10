'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { LiveBenchmarkSpec } from '@/lib/preset-view-data';
import { Navbar } from './Navbar';

interface PitchDeckClientProps {
  specs: LiveBenchmarkSpec[];
  subqOnline: boolean;
}

const SLIDE_COUNT = 8;

const SLIDE_TITLES = [
  'ChronoTrace — Creative Mode Deck',
  'Problem Thesis',
  'Verified Metrics',
  'System Architecture',
  'Savant 4M vs. Top-5 RAG',
  'Four-Stage Runtime Flow',
  'Three Modes Compared',
  'Open Live Workbench',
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

  const step = useCallback((delta: number) => {
    setActiveSlide((prev) => Math.max(0, Math.min(SLIDE_COUNT - 1, prev + delta)));
  }, []);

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

  const poolRecall = Math.round((poolSpec?.ragBaseline.recall ?? 0.33) * 100);
  const cacheRecall = Math.round((cacheSpec?.ragBaseline.recall ?? 0.67) * 100);
  const creditsRecall = Math.round((creditsSpec?.ragBaseline.recall ?? 0.33) * 100);
  const minRecall = Math.min(poolRecall, cacheRecall, creditsRecall);
  const liveRunCount = specs.filter((s) => s.liveResult !== null).length;

  const chartBars = [
    { label: 'Relay RAG', pct: poolRecall, fill: 'var(--cm-orange)' },
    { label: 'Relay Savant', pct: 100, fill: 'var(--cm-green)' },
    { label: 'Edge RAG', pct: cacheRecall, fill: 'var(--cm-pink)' },
    { label: 'Edge Savant', pct: 100, fill: 'var(--cm-green)' },
    { label: 'Ledger RAG', pct: creditsRecall, fill: 'var(--cm-orange)' },
    { label: 'Ledger Savant', pct: 100, fill: 'var(--cm-green)' },
  ];

  return (
    <div className={`cm-deck-shell ${deckMounted ? 'js' : ''}`}>
      <a href="#pitch-stage" className="skip-link">
        Skip to main content
      </a>

      <Navbar activeRoute="pitch" />

      <main
        id="pitch-stage"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-8 pt-2 md:px-10 md:pt-4"
        aria-roledescription="presentation"
        aria-label="ChronoTrace Creative Mode Pitch Deck"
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
        <div className="cm-frame">
          <div className="cm-viewport">
            <div className="cm-track" style={{ transform: `translateX(-${activeSlide * 100}%)` }}>
              {/* Slide 1: Creative Mode Title / Poster */}
              <section
                aria-hidden={activeSlide !== 0}
                className={`cm-slide ${activeSlide === 0 ? 'is-active' : ''}`}
              >
                <div className="cm-topbar">
                  <div className="flex items-center gap-3">
                    <span className="cm-tagline-rule" aria-hidden="true" />
                    <span>Vol. 01 / Edition 2026</span>
                  </div>
                  <span className="cm-pill">Creative Mode</span>
                </div>

                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  <div className="flex flex-col gap-6 lg:col-span-7">
                    <h1 className="cm-display cm-display-caps cm-display-hero">
                      <span className="block">Chrono</span>
                      <span className="block text-[color:var(--cm-orange)]">Trace</span>
                    </h1>
                    <p className="max-w-[44ch] text-[18px] leading-[1.45] text-[color:var(--cm-ink-2)]">
                      Repository-scale causal incident debugging: full codebase, chronological git
                      diffs, and stack trace solved in one 4M-token SubQ Savant request.
                    </p>
                  </div>

                  <div className="cm-poster lg:col-span-5" aria-hidden="true">
                    <div className="cm-switch">
                      <div className="cm-lever" />
                      <div className="flex items-center justify-between text-[13px] font-bold">
                        <span style={{ fontFamily: 'var(--f-cm-display)' }}>Live 4M</span>
                        <span style={{ fontFamily: 'var(--f-cm-mono)' }}>
                          {subqOnline ? 'API On' : 'Key Req'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="cm-meta">
                  <span>SubQ Savant 1.4 and SubQ Snap 1.3</span>
                  <span>
                    01
                    <span className="cm-meta-dot" aria-hidden="true" />
                    08
                  </span>
                </div>
              </section>

              {/* Slide 2: Section Intro / Two Column */}
              <section
                aria-hidden={activeSlide !== 1}
                className={`cm-slide ${activeSlide === 1 ? 'is-active' : ''}`}
              >
                <div className="cm-topbar">
                  <span>Section 01</span>
                  <span className="cm-pill">Chapter Opener</span>
                </div>

                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  <div className="flex flex-col gap-5 lg:col-span-6">
                    <h2 className="cm-display cm-display-caps cm-display-lg">
                      Flip the
                      <br />
                      trace.
                    </h2>
                    <span className="cm-kicker">A stack trace is too late</span>
                    <div className="mt-2 w-fit cm-marker">3 Commits, 1 Call</div>
                  </div>

                  <div className="flex flex-col gap-5 lg:col-span-6">
                    <div className="space-y-4 text-[17px] leading-[1.55] text-[color:var(--cm-ink-2)]">
                      <p>
                        Production outages rarely live inside one recent diff. An ignored reaper
                        flag in September, a retry burst multiplier in October, and an early return
                        in December trigger only together.
                      </p>
                      <p>
                        Chunked Top-5 RAG scores keywords in the stack trace and pulls isolated
                        lines from the crash site, dropping earlier configuration diffs that share
                        zero error strings.
                      </p>
                      <p>
                        ChronoTrace packs up to 3.5M tokens sequentially into SubQ Savant 1.4 so the
                        origin, amplifier, and trigger resolve as one causal graph.
                      </p>
                    </div>
                    <div className="cm-ix" aria-hidden="true">
                      <div className="cm-ix-circle" />
                    </div>
                  </div>
                </div>

                <div className="cm-meta">
                  <span>Origin, Amplifier, Trigger</span>
                  <span>
                    02
                    <span className="cm-meta-dot" aria-hidden="true" />
                    08
                  </span>
                </div>
              </section>

              {/* Slide 3: Stat Grid 2x2 */}
              <section
                aria-hidden={activeSlide !== 2}
                className={`cm-slide ${activeSlide === 2 ? 'is-active' : ''}`}
              >
                <div className="cm-topbar">
                  <span>By the numbers</span>
                  <span className="cm-pill">Live Benchmarks</span>
                </div>

                <div className="flex flex-col justify-center gap-6">
                  <h2 className="cm-display cm-display-caps cm-display-md">Four figures, one proof.</h2>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <article className="cm-stat-cell cm-stat-cell--green">
                      <div className="flex items-start justify-between gap-2">
                        <span className="cm-display text-[48px] md:text-[64px]">4.0M</span>
                        <span style={{ fontFamily: 'var(--f-cm-mono)' }}>/01</span>
                      </div>
                      <div>
                        <p
                          className="text-[13px] font-medium"
                          style={{ fontFamily: 'var(--f-cm-mono)' }}
                        >
                          Savant Window Ceiling
                        </p>
                        <p className="mt-1 text-[15px] leading-[1.4] opacity-90">
                          3.5M packed integer ceiling checked by an immutable state machine in
                          budget-state.mjs.
                        </p>
                      </div>
                    </article>

                    <article className="cm-stat-cell cm-stat-cell--pink">
                      <div className="flex items-start justify-between gap-2">
                        <span className="cm-display text-[48px] md:text-[64px]">{minRecall}%</span>
                        <span style={{ fontFamily: 'var(--f-cm-mono)' }}>/02</span>
                      </div>
                      <div>
                        <p
                          className="text-[13px] font-medium"
                          style={{ fontFamily: 'var(--f-cm-mono)' }}
                        >
                          BM25 Top-5 Floor Recall
                        </p>
                        <p className="mt-1 text-[15px] leading-[1.4] text-[color:var(--cm-ink-2)]">
                          Deterministic lexical chunking drops historical root commits on{' '}
                          {poolSpec?.repoName ?? 'acme/checkout-relay'}.
                        </p>
                      </div>
                    </article>

                    <article className="cm-stat-cell cm-stat-cell--paper">
                      <div className="flex items-start justify-between gap-2">
                        <span className="cm-display text-[48px] md:text-[64px]">43/55</span>
                        <span style={{ fontFamily: 'var(--f-cm-mono)' }}>/03</span>
                      </div>
                      <div>
                        <p
                          className="text-[13px] font-medium"
                          style={{ fontFamily: 'var(--f-cm-mono)' }}
                        >
                          Planted Mutations Killed
                        </p>
                        <p className="mt-1 text-[15px] leading-[1.4] text-[color:var(--cm-ink-2)]">
                          Exhaustive 14-state BFS checker plus Vitest and live E2E verification.
                        </p>
                      </div>
                    </article>

                    <article className="cm-stat-cell cm-stat-cell--orange">
                      <div className="flex items-start justify-between gap-2">
                        <span className="cm-display text-[48px] md:text-[64px]">$0.01/M</span>
                        <span style={{ fontFamily: 'var(--f-cm-mono)' }}>/04</span>
                      </div>
                      <div>
                        <p
                          className="text-[13px] font-medium"
                          style={{ fontFamily: 'var(--f-cm-mono)' }}
                        >
                          Cached Follow-Up Read
                        </p>
                        <p className="mt-1 text-[15px] leading-[1.4] text-[color:var(--cm-ink)]">
                          Subsequent questions resume server state via previous_response_id
                          without re-sending the repository.
                        </p>
                      </div>
                    </article>
                  </div>
                </div>

                <div className="cm-meta">
                  <span>Metrics Overview</span>
                  <span>
                    03
                    <span className="cm-meta-dot" aria-hidden="true" />
                    08
                  </span>
                </div>
              </section>

              {/* Slide 4: Stacked Architecture Diagram */}
              <section
                aria-hidden={activeSlide !== 3}
                className={`cm-slide ${activeSlide === 3 ? 'is-active' : ''}`}
              >
                <div className="cm-topbar">
                  <span>System Diagram</span>
                  <span className="cm-pill">Schematic / A</span>
                </div>

                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  <div className="flex flex-col gap-5 lg:col-span-5">
                    <h2 className="cm-display cm-display-caps cm-display-lg">
                      A stack of
                      <br />
                      ordered
                      <br />
                      context.
                    </h2>
                    <p className="text-[16px] leading-[1.5] text-[color:var(--cm-ink-2)]">
                      Four deterministic layers sit inside one HTTP transaction, replacing brittle
                      chunk indexing with whole-repository causal synthesis.
                    </p>
                    <div
                      className="flex flex-col gap-3 text-[13px]"
                      style={{ fontFamily: 'var(--f-cm-mono)' }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 border-2 border-[color:var(--cm-ink)] bg-[color:var(--cm-pink)]" />
                        <span>Layer 01, Input guard &amp; budget packer</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 border-2 border-[color:var(--cm-ink)] bg-[color:var(--cm-yellow)]" />
                        <span>Layer 02, Chunked BM25 baseline scorer</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 border-2 border-[color:var(--cm-ink)] bg-[color:var(--cm-orange)]" />
                        <span>Layer 03, SubQ Snap 1.3 diff pre-triage</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 border-2 border-[color:var(--cm-ink)] bg-[color:var(--cm-paper-2)]" />
                        <span>Layer 04, SubQ Savant 1.4 JSON Schema call</span>
                      </div>
                    </div>
                  </div>

                  <div className="cm-iso lg:col-span-7" aria-hidden="true">
                    <div className="cm-iso-blk cm-iso-blk--pink">
                      Layer / 01, budget-state.mjs (3.5M cap)
                    </div>
                    <div className="cm-iso-blk cm-iso-blk--yellow">
                      Layer / 02, rag-baseline.ts (2048c shards)
                    </div>
                    <div className="cm-iso-blk cm-iso-blk--orange">
                      Layer / 03, subq-snap-1.3 (/v1/systemone)
                    </div>
                    <div className="cm-iso-blk cm-iso-blk--paper">
                      Layer / 04, subq-savant-1.4 (/v1/responses)
                    </div>
                  </div>
                </div>

                <div className="cm-meta">
                  <span>Architecture</span>
                  <span>
                    04
                    <span className="cm-meta-dot" aria-hidden="true" />
                    08
                  </span>
                </div>
              </section>

              {/* Slide 5: Vertical Bar Chart */}
              <section
                aria-hidden={activeSlide !== 4}
                className={`cm-slide ${activeSlide === 4 ? 'is-active' : ''}`}
              >
                <div className="cm-topbar">
                  <span>Empirical Readout</span>
                  <span className="cm-pill">Chart / Recall %</span>
                </div>

                <div className="flex flex-col justify-center gap-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <h2 className="cm-display cm-display-caps cm-display-md max-w-[16ch]">
                      Culprit recall across repositories.
                    </h2>
                    <div
                      className="flex flex-wrap gap-4 text-[13px]"
                      style={{ fontFamily: 'var(--f-cm-mono)' }}
                    >
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 border-2 border-[color:var(--cm-ink)] bg-[color:var(--cm-green)]" />
                        SubQ Savant 4M (3/3)
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 border-2 border-[color:var(--cm-ink)] bg-[color:var(--cm-orange)]" />
                        BM25 Top-5 RAG
                      </span>
                    </div>
                  </div>

                  <div className="cm-chart-box">
                    <div className="cm-bars">
                      {chartBars.map((bar) => (
                        <div key={bar.label} className="cm-bar-col">
                          <span
                            className="fig text-[16px] md:text-[20px]"
                            style={{ fontFamily: 'var(--f-cm-display)' }}
                          >
                            {bar.pct}%
                          </span>
                          <div
                            className="cm-bar-fill"
                            style={{
                              height: `${Math.max(18, Math.round(bar.pct * 1.8))}px`,
                              backgroundColor: bar.fill,
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    <div
                      className="grid grid-cols-6 gap-2 text-center text-[12px]"
                      style={{ fontFamily: 'var(--f-cm-mono)' }}
                    >
                      {chartBars.map((bar) => (
                        <span key={bar.label}>{bar.label}</span>
                      ))}
                    </div>

                    <p
                      className="text-[13px] text-[color:var(--cm-ink-2)]"
                      style={{ fontFamily: 'var(--f-cm-mono)' }}
                    >
                      Fig. 01: Computed from exact 2048-char shards (topK=5) inside
                      src/lib/rag-baseline.ts vs. packed full-context synthesis.
                    </p>
                  </div>
                </div>

                <div className="cm-meta">
                  <span>Figure One</span>
                  <span>
                    05
                    <span className="cm-meta-dot" aria-hidden="true" />
                    08
                  </span>
                </div>
              </section>

              {/* Slide 6: Four-Step Process Row */}
              <section
                aria-hidden={activeSlide !== 5}
                className={`cm-slide ${activeSlide === 5 ? 'is-active' : ''}`}
              >
                <div className="cm-topbar">
                  <span>How it works</span>
                  <span className="cm-pill">Four Steps</span>
                </div>

                <div className="flex flex-col justify-center gap-6">
                  <div className="border-b-[3px] border-dashed border-[color:var(--cm-ink)] pb-4">
                    <h2 className="cm-display cm-display-caps cm-display-md">
                      One trace, four synchronous stages.
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
                    <article className="cm-step-card cm-step-card--paper">
                      <span className="cm-display text-[56px]">01</span>
                      <h3 className="cm-display text-[22px]">Pack</h3>
                      <p className="text-[15px] leading-[1.45] text-[color:var(--cm-ink-2)]">
                        Reject demoOnly flags, sanitize GitHub slugs, and pack sorted code plus
                        commit diffs inside 3.5M tokens.
                      </p>
                    </article>

                    <article className="cm-step-card cm-step-card--pink">
                      <span className="cm-display text-[56px]">02</span>
                      <h3 className="cm-display text-[22px]">Compare</h3>
                      <p className="text-[15px] leading-[1.45] text-[color:var(--cm-ink-2)]">
                        Run deterministic Top-5 BM25 retrieval across 2048-character shards to flag
                        RAG blind spots.
                      </p>
                    </article>

                    <article className="cm-step-card cm-step-card--yellow">
                      <span className="cm-display text-[56px]">03</span>
                      <h3 className="cm-display text-[22px]">Pre-score</h3>
                      <p className="text-[15px] leading-[1.45] text-[color:var(--cm-ink-2)]">
                        Evaluate up to 35 diffs in parallel on SubQ Snap 1.3 (/v1/systemone) for noul
                        suspicion priors.
                      </p>
                    </article>

                    <article className="cm-step-card cm-step-card--green">
                      <span className="cm-display text-[56px]">04</span>
                      <h3 className="cm-display text-[22px]">Synthesize</h3>
                      <p className="text-[15px] leading-[1.45] opacity-95">
                        Return causal SVG chain, unified diff, regression test, and cached response
                        handle via Savant 1.4.
                      </p>
                    </article>
                  </div>
                </div>

                <div className="cm-meta">
                  <span>Method Flow</span>
                  <span>
                    06
                    <span className="cm-meta-dot" aria-hidden="true" />
                    08
                  </span>
                </div>
              </section>

              {/* Slide 7: Comparison Table + Rotated Badge */}
              <section
                aria-hidden={activeSlide !== 6}
                className={`cm-slide ${activeSlide === 6 ? 'is-active' : ''}`}
              >
                <div className="cm-topbar">
                  <span>Side by side</span>
                  <span className="cm-pill">Comparison</span>
                </div>

                <div className="flex flex-col justify-center gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="cm-display cm-display-caps cm-display-md">
                      Three options, compared.
                    </h2>
                    <span className="cm-badge-rotated">No chunking</span>
                  </div>

                  <div className="cm-table-wrap">
                    <table className="cm-table">
                      <thead>
                        <tr>
                          <th scope="col">Criterion</th>
                          <th scope="col">Manual blame</th>
                          <th scope="col">Top-5 RAG</th>
                          <th scope="col">ChronoTrace</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="cm-col-label">Context scope</td>
                          <td className="cm-col-pink">1 file at a time</td>
                          <td className="cm-col-green">5 x 2048c chunks</td>
                          <td className="cm-col-orange">Whole repo up to 3.5M</td>
                        </tr>
                        <tr>
                          <td className="cm-col-label">Culprit recall</td>
                          <td className="cm-col-pink">Line-level only</td>
                          <td className="cm-col-green">33% to 67% recall</td>
                          <td className="cm-col-orange">Links origin + trigger</td>
                        </tr>
                        <tr>
                          <td className="cm-col-label">Output</td>
                          <td className="cm-col-pink">Manual hypothesis</td>
                          <td className="cm-col-green">Unlinked snippets</td>
                          <td className="cm-col-orange">Unified diff + test</td>
                        </tr>
                        <tr>
                          <td className="cm-col-label">Follow-up</td>
                          <td className="cm-col-pink">Re-grep logs</td>
                          <td className="cm-col-green">Re-embed shards</td>
                          <td className="cm-col-orange">previous_response_id</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="cm-meta">
                  <span>Options Matrix</span>
                  <span>
                    07
                    <span className="cm-meta-dot" aria-hidden="true" />
                    08
                  </span>
                </div>
              </section>

              {/* Slide 8: Closing Big Mark + Workbench Launch + Rotated Stamp */}
              <section
                aria-hidden={activeSlide !== 7}
                className={`cm-slide ${activeSlide === 7 ? 'is-active' : ''}`}
              >
                <div className="cm-topbar">
                  <span>End of deck</span>
                  <span className="cm-pill">Live Ready</span>
                </div>

                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  <div className="flex flex-col gap-6 lg:col-span-8">
                    <h2 className="cm-display cm-display-caps cm-display-hero">
                      Run it
                      <br />
                      live now.
                    </h2>
                    <p className="max-w-[46ch] text-[18px] leading-[1.45] text-[color:var(--cm-ink-2)]">
                      Inspect any of the three curated multi-commit incidents ({liveRunCount} cached
                      in session store) or point ChronoTrace at any public GitHub repository.
                    </p>
                    <div className="flex flex-wrap gap-4">
                      <Link
                        href="/workbench"
                        className="inline-flex min-h-[48px] items-center border-[3px] border-[color:var(--cm-ink)] bg-[color:var(--cm-ink)] px-6 text-[14px] font-semibold text-[color:var(--cm-paper)] no-underline hover:bg-[color:var(--cm-green)]"
                        style={{ fontFamily: 'var(--f-cm-mono)' }}
                      >
                        Open live workbench
                      </Link>
                      <Link
                        href="/how-it-works"
                        className="inline-flex min-h-[48px] items-center border-[3px] border-[color:var(--cm-ink)] bg-[color:var(--cm-paper)] px-6 text-[14px] font-semibold text-[color:var(--cm-ink)] no-underline hover:bg-[color:var(--cm-yellow)]"
                        style={{ fontFamily: 'var(--f-cm-mono)' }}
                      >
                        Inspect architecture
                      </Link>
                    </div>
                  </div>

                  <div className="flex justify-start lg:col-span-4 lg:justify-end" aria-hidden="true">
                    <div className="cm-stamp">
                      <div className="cm-stamp-inner">
                        <span className="cm-display text-[36px]">08/08</span>
                        <span
                          className="mt-1 text-[12px]"
                          style={{ fontFamily: 'var(--f-cm-mono)' }}
                        >
                          Savant 4M
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="cm-meta">
                  <span>Closing Card</span>
                  <span>
                    08
                    <span className="cm-meta-dot" aria-hidden="true" />
                    08
                  </span>
                </div>
              </section>
            </div>
          </div>
        </div>

        {/* Slide navigation controls aligned to same grid width */}
        <div className="cm-controls">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={activeSlide === 0}
            aria-label="Previous slide"
            className="cm-ctrl-btn"
          >
            Prev
          </button>

          <div className="cm-dots" role="group" aria-label="Slide index">
            {SLIDE_TITLES.map((title, idx) => (
              <button
                key={title}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Slide ${idx + 1}: ${title}`}
                aria-current={activeSlide === idx ? 'step' : undefined}
                className="cm-dot-btn"
              >
                <span className="cm-dot-pip" aria-hidden="true" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span
              className="text-[13px]"
              style={{ fontFamily: 'var(--f-cm-mono)' }}
              aria-live="polite"
            >
              {String(activeSlide + 1).padStart(2, '0')} / {String(SLIDE_COUNT).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={activeSlide === SLIDE_COUNT - 1}
              aria-label="Next slide"
              className="cm-ctrl-btn"
            >
              Next
            </button>
          </div>
        </div>
      </main>

      <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] py-8 text-[13px] text-[var(--color-muted)]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between md:px-10">
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
            ChronoTrace
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Overview
            </Link>
            <Link
              href="/how-it-works"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              How it works
            </Link>
            <Link
              href="/workbench"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Workbench
            </Link>
            <Link
              href="/pipeline"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Pipeline
            </Link>
            <span>SubQ Savant 1.4 and SubQ Snap 1.3</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
