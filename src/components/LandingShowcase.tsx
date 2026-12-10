'use client';

import { useState } from 'react';
import Link from 'next/link';
import { domMax, LazyMotion, MotionConfig, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import type { LiveBenchmarkSpec } from '@/lib/preset-view-data';
import { Navbar } from './Navbar';

interface LandingShowcaseProps {
  specs: LiveBenchmarkSpec[];
  subqOnline: boolean;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const PREVIEW_LABELS: Record<string, string> = {
  'stripe-webhook-pool-deadlock': 'Pool leak',
  'multi-tenant-cache-bleed': 'Cache bleed',
  'double-credit-refund-race': 'Ledger race',
};

export function LandingShowcase({ specs, subqOnline }: LandingShowcaseProps) {
  const reduce = useReducedMotion();
  const primary = specs[0]!;
  const primaryChain = primary.liveResult?.analysis.causalChain ?? null;

  const [heroCommitIdx, setHeroCommitIdx] = useState(
    primaryChain ? Math.max(0, primaryChain.length - 1) : 0,
  );
  const [selectedPreviewIdx, setSelectedPreviewIdx] = useState(0);

  const heroCommits = primaryChain
    ? primaryChain.map((c) => ({
        step: c.step,
        title: c.title,
        sha: c.sha,
        file: c.file,
        mechanism: c.mechanism,
      }))
    : primary.commitsPreview.map((c, i) => ({
        step: i + 1,
        title: c.title,
        sha: c.sha,
        file: c.author,
        mechanism: `Commit ${c.sha} ingested on ${c.dateIso.slice(0, 10)}; queued for live SubQ Snap + Savant 4M analysis.`,
      }));

  const clampedHeroIdx = Math.min(heroCommitIdx, Math.max(0, heroCommits.length - 1));
  const heroSlip = heroCommits[clampedHeroIdx] ?? heroCommits[0];
  const heroSignal = primary.stackTrace.split('\n')[0]?.slice(0, 56) ?? primary.repoName;

  const activePreview = specs[selectedPreviewIdx] ?? primary;
  const activeLive = activePreview.liveResult;
  const ragPct = Math.round(activePreview.ragBaseline.recall * 100);

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <div className="flex min-h-screen flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
          <main id="main-content" tabIndex={-1} className="flex-1">
            {/* 1. Felt Desk Hero (Hallmark Coral stationery composition) */}
            <section
              id="top"
              aria-labelledby="hero-heading"
              className="desk border-b border-[var(--color-rule)] pb-16 md:pb-24"
            >
              <Navbar activeRoute="home" />

              <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-4 pt-10 md:grid-cols-12 md:gap-12 md:px-10 md:pt-14">
                <div className="min-w-0 md:col-span-5">
                  <h1
                    id="hero-heading"
                    className="max-w-[14ch] text-[clamp(2.55rem,5vw,4.1rem)] font-semibold leading-[0.99] tracking-[-0.035em] text-[var(--color-ink)]"
                  >
                    Find the commit behind the crash.
                  </h1>

                  <p className="mt-5 max-w-[40ch] text-[17px] leading-[1.55] text-[var(--color-ink-2)]">
                    Repository forensics that reads full codebases and git history in one 4M-token
                    SubQ Savant call, then hands you the fix.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <Link
                      href="/workbench"
                      className="btn btn-ink whitespace-nowrap text-[14px] no-underline"
                    >
                      Open workbench
                    </Link>

                    <Link
                      href="/pipeline"
                      className="stock-action whitespace-nowrap text-[14px] no-underline"
                    >
                      See how it traces
                    </Link>
                  </div>

                  <p className="mt-4 text-[13px] text-[var(--color-muted)]">
                    {subqOnline
                      ? 'Live SubQ Savant 4M key active. All traces execute against live SubQ endpoints.'
                      : 'Configure SUBQ_API_KEY in .env.local to execute live multi-commit traces.'}
                  </p>
                </div>

                {/* Tilted Cotton Stationery Desk Arrangement */}
                <div className="min-w-0 md:col-span-7">
                  <div className="relative mx-auto flex max-w-[600px] flex-col gap-4 py-2 lg:block lg:min-h-[510px]">
                    <svg width="0" height="0" className="absolute" aria-hidden="true">
                      <defs>
                        <filter id="coral-press-grain">
                          <feTurbulence
                            type="fractalNoise"
                            baseFrequency="0.9"
                            numOctaves="2"
                            result="noise"
                          />
                          <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.9" />
                        </filter>
                      </defs>
                    </svg>

                    {/* Primary Cotton Dossier Sheet */}
                    <m.div
                      initial={reduce ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE_OUT }}
                      className="stock relative w-full p-6 lg:ml-auto lg:w-[375px] lg:rotate-[2deg]"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-5 top-4 select-none text-[26px] font-semibold tracking-tight text-[var(--color-paper-3)]"
                      >
                        C
                      </span>

                      <div className="text-[12px] font-medium text-[var(--color-muted)]">
                        {primary.liveResult ? 'Live SubQ Savant run' : 'Repository bundle'}
                      </div>
                      <div className="mt-0.5 font-mono text-[13px] font-medium text-[var(--color-print)]">
                        {primary.repoName}
                      </div>

                      <div className="mt-4 text-[18px] font-semibold tracking-[-0.025em] text-[var(--color-print)]">
                        Commits{' '}
                        <span className="fig text-[16px] font-normal">
                          {primary.commitsCount}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-4 text-[12px] text-[var(--color-muted)]">
                        <span>
                          Packed{' '}
                          <span className="fig">{(primary.estimatedTokens / 1000).toFixed(1)}k</span>
                        </span>
                        <span>
                          Files <span className="fig">{primary.filesCount}</span>
                        </span>
                      </div>

                      <div className="mt-4 divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)]">
                        {heroCommits.map((node, idx) => {
                          const active = idx === clampedHeroIdx;
                          return (
                            <button
                              key={node.sha}
                              type="button"
                              onClick={() => setHeroCommitIdx(idx)}
                              className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 py-2 text-left transition-colors ${
                                active
                                  ? 'text-[var(--color-print)]'
                                  : 'text-[var(--color-ink-2)] hover:text-[var(--color-print)]'
                              }`}
                            >
                              <span className="min-w-0 flex-1 text-[12.5px] font-medium leading-snug">
                                {node.title}
                              </span>
                              <span
                                className={`fig shrink-0 text-[12px] ${
                                  active
                                    ? 'font-semibold text-[var(--color-paid)]'
                                    : 'text-[var(--color-muted)]'
                                }`}
                              >
                                {node.sha}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-3">
                        <div className="text-[12px] text-[var(--color-muted)]">
                          {primaryChain ? (
                            <>
                              <span>Savant</span>{' '}
                              <span className="fig font-semibold text-[var(--color-print)]">
                                {primaryChain.length}/{primaryChain.length}
                              </span>
                            </>
                          ) : (
                            <>
                              <span>BM25 RAG</span>{' '}
                              <span className="fig font-semibold text-[var(--color-print)]">
                                {Math.round(primary.ragBaseline.recall * 100)}%
                              </span>
                            </>
                          )}
                        </div>

                        <span
                          className="coral-stamp"
                          style={{ filter: 'url(#coral-press-grain)' }}
                        >
                          {primary.liveResult ? 'Traced' : 'Ready'}
                        </span>
                      </div>
                    </m.div>

                    {/* Windowed Crash Envelope */}
                    <div className="stock relative w-full p-5 lg:absolute lg:bottom-0 lg:left-0 lg:w-[270px] lg:-rotate-[1.5deg]">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[12px] font-medium text-[var(--color-muted)]">
                          Crash signal
                        </span>
                        <span className="rounded-[4px] border border-[var(--color-rule-2)] bg-[var(--color-paper)] px-2 py-0.5 text-[12px] font-medium text-[var(--color-ink-2)]">
                          Commit {heroSlip?.step ?? 1}
                        </span>
                      </div>

                      <div className="mt-3.5 rounded-[4px] border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-2.5 font-mono text-[12px] leading-relaxed text-[var(--color-print)]">
                        {heroSignal}
                      </div>
                    </div>

                    {/* Tucked Causal Reply Card */}
                    {heroSlip && (
                      <div className="stock relative w-full p-4 lg:absolute lg:bottom-0 lg:right-0 lg:w-[270px] lg:rotate-[2.5deg]">
                        <div className="font-mono text-[12px] text-[var(--color-paid)]">
                          {heroSlip.file}
                        </div>
                        <p className="mt-1.5 text-[12.5px] leading-snug text-[var(--color-print)]">
                          {heroSlip.mechanism}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Target Repositories & Live Status Switcher */}
            <section
              aria-labelledby="receive-heading"
              className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] py-16 md:py-24"
            >
              <div className="mx-auto max-w-[1440px] px-4 md:px-10">
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                  <div>
                    <h2
                      id="receive-heading"
                      className="text-[clamp(1.75rem,3vw,2.4rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--color-ink)]"
                    >
                      Inspect real codebases, live.
                    </h2>
                    <p className="mt-2.5 max-w-[52ch] text-[16px] leading-[1.55] text-[var(--color-ink-2)]">
                      Every trace packs source files, commits, and crash logs into live SubQ API
                      calls without pre-canned answers.
                    </p>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[12px] font-medium text-[var(--color-muted)]">
                      Benchmark target
                    </div>
                    <div
                      className="groove flex flex-wrap p-[3px]"
                      role="tablist"
                      aria-label="Preview benchmark target"
                    >
                      {specs.map((spec, idx) => {
                        const active = idx === selectedPreviewIdx;
                        return (
                          <button
                            key={spec.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setSelectedPreviewIdx(idx)}
                            className={`min-h-[44px] cursor-pointer whitespace-nowrap rounded-[7px] px-3.5 text-[13px] font-medium transition-colors ${
                              active
                                ? 'stock text-[var(--color-ink)]'
                                : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                            }`}
                          >
                            {PREVIEW_LABELS[spec.id] ?? spec.repoName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Layered Two-Sheet Preview (live telemetry when run, honest baseline scan otherwise) */}
                <div className="relative mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                  <div className="stock min-w-0 p-6 sm:p-8 lg:col-span-7">
                    <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--color-rule)] pb-4">
                      <div>
                        <span className="text-[12px] font-medium text-[var(--color-muted)]">
                          {activeLive ? 'Live SubQ Savant result' : 'Target specification'}
                        </span>
                        <h3 className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-[var(--color-print)]">
                          {activeLive ? activeLive.analysis.incidentTitle : activePreview.title}
                        </h3>
                      </div>
                      <code className="font-mono text-[12px] text-[var(--color-paid)]">
                        {activePreview.repoName}
                      </code>
                    </div>

                    <p className="mt-4 max-w-[62ch] text-[14.5px] leading-[1.6] text-[var(--color-ink-2)]">
                      {activeLive ? activeLive.analysis.rootCauseSummary : activePreview.summary}
                    </p>

                    <div className="mt-6 space-y-2.5 border-t border-[var(--color-rule)] pt-4">
                      {(activeLive
                        ? activeLive.analysis.causalChain.map((n) => ({
                            step: `0${n.step}`,
                            title: n.title,
                            meta: `${n.sha} (${n.roleInChain})`,
                          }))
                        : activePreview.commitsPreview.map((c, idx) => ({
                            step: `0${idx + 1}`,
                            title: c.title,
                            meta: `${c.sha} (${c.author})`,
                          }))
                      ).map((row) => (
                        <div
                          key={row.meta}
                          className="flex flex-wrap items-baseline justify-between gap-3 text-[13.5px]"
                        >
                          <div className="flex min-w-0 items-baseline gap-2.5">
                            <span className="fig text-[12px] font-medium text-[var(--color-muted)]">
                              {row.step}
                            </span>
                            <span className="font-medium text-[var(--color-ink)]">{row.title}</span>
                          </div>
                          <span className="font-mono text-[12px] text-[var(--color-muted)]">
                            {row.meta}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-7 flex flex-wrap items-center gap-4">
                      <Link
                        href={`/workbench?preset=${encodeURIComponent(activePreview.id)}`}
                        className="btn btn-ink whitespace-nowrap text-[14px] no-underline"
                      >
                        Run live trace in workbench
                      </Link>
                      <span className="fig text-[13px] text-[var(--color-muted)]">
                        {activeLive
                          ? `Live Savant ${activeLive.analysis.causalChain.length} linked (${(activeLive.usage.latencyMs / 1000).toFixed(1)}s)`
                          : `Top-5 BM25 RAG recall ${ragPct}%`}
                      </span>
                    </div>
                  </div>

                  {/* Right Sheet: Live Fix Diff (when run) OR Live BM25 Shards & Stack Signal */}
                  <div className="stock min-w-0 p-6 sm:p-7 lg:col-span-5 lg:mt-6">
                    {activeLive ? (
                      <>
                        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-rule)] pb-4">
                          <div>
                            <span className="text-[12px] font-medium text-[var(--color-muted)]">
                              Generated live patch
                            </span>
                            <div className="mt-1 font-mono text-[13px] font-medium text-[var(--color-print)]">
                              {activeLive.analysis.patch.targetFile}
                            </div>
                          </div>
                          <span className="coral-stamp">Live</span>
                        </div>
                        <p className="mt-4 text-[13.5px] leading-[1.55] text-[var(--color-ink-2)]">
                          {activeLive.analysis.patch.explanation}
                        </p>
                        <pre className="mt-4 max-h-48 overflow-auto rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3.5 font-mono text-[12px] leading-[1.6] text-[var(--color-print)]">
                          {activeLive.analysis.patch.unifiedDiff.split('\n').slice(0, 10).join('\n')}
                        </pre>
                      </>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-rule)] pb-4">
                          <div>
                            <span className="text-[12px] font-medium text-[var(--color-muted)]">
                              Chunked BM25 baseline
                            </span>
                            <div className="mt-1 font-mono text-[13px] font-medium text-[var(--color-print)]">
                              {activePreview.ragBaseline.missedCulpritShas.length} commits missed
                            </div>
                          </div>
                          <span className="coral-stamp">{ragPct}%</span>
                        </div>
                        <p className="mt-4 text-[13.5px] leading-[1.55] text-[var(--color-ink-2)]">
                          {activePreview.ragBaseline.explanation}
                        </p>
                        <pre className="mt-4 max-h-48 overflow-auto rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3.5 font-mono text-[12px] leading-[1.6] text-[var(--color-print)]">
                          {activePreview.stackTrace}
                        </pre>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Dark Ink Board Band */}
            <section aria-labelledby="board-heading" className="board py-16 md:py-24">
              <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-4 md:grid-cols-12 md:px-10">
                <div className="min-w-0 md:col-span-6">
                  <div className="fig text-[clamp(2.75rem,6vw,4.5rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-[var(--color-board-type)]">
                    4M <span className="text-[22px] font-medium tracking-normal opacity-75">tokens</span>
                  </div>
                  <h2
                    id="board-heading"
                    className="mt-5 max-w-[20ch] text-[clamp(1.65rem,2.8vw,2.2rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-[var(--color-board-type)]"
                  >
                    One request holds every commit diff in memory together.
                  </h2>
                  <p className="mt-4 max-w-[48ch] text-[15.5px] leading-[1.6] text-[var(--color-board-type)] opacity-80">
                    Top-K retrieval stops at the commit that mentions your crash string. Reading
                    code and history together surfaces config shifts and capacity changes from weeks
                    earlier.
                  </p>
                </div>

                <div className="min-w-0 md:col-span-6">
                  <div className="board-card p-6 sm:p-8">
                    <div className="flex items-baseline justify-between border-b border-[var(--color-rule)] pb-4">
                      <span className="text-[16px] font-semibold text-[var(--color-print)]">
                        Baseline vs. Live Savant
                      </span>
                      <span className="fig text-[13px] font-medium text-[var(--color-muted)]">
                        {specs.length} repositories
                      </span>
                    </div>

                    <div className="mt-4 divide-y divide-[var(--color-rule)]">
                      {specs.map((spec) => (
                        <div
                          key={spec.id}
                          className="flex items-center justify-between gap-4 py-3 text-[13.5px]"
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-[12.5px] font-medium text-[var(--color-print)]">
                              {spec.repoName}
                            </div>
                            <div className="text-[12.5px] text-[var(--color-muted)]">
                              BM25 missed {spec.ragBaseline.missedCulpritShas.length} culprit commits
                            </div>
                          </div>
                          <div className="fig shrink-0 text-right">
                            {spec.liveResult ? (
                              <span className="font-semibold text-[var(--color-paid)]">
                                {spec.liveResult.analysis.causalChain.length} linked
                              </span>
                            ) : (
                              <span className="text-[var(--color-muted)]">
                                {Math.round(spec.ragBaseline.recall * 100)}% RAG
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <Link
                        href="/workbench"
                        className="btn btn-ink whitespace-nowrap text-[14px] no-underline"
                      >
                        Run live workbench
                      </Link>
                      <Link
                        href="/pipeline"
                        className="stock-action whitespace-nowrap text-[14px] no-underline"
                      >
                        Read pipeline architecture
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </main>

          <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] py-9 text-[13px] text-[var(--color-muted)]">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between md:px-10">
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
                ChronoTrace
              </span>
              <div className="flex flex-wrap items-center gap-6">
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
      </MotionConfig>
    </LazyMotion>
  );
}
