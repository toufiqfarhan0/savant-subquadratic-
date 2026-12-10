'use client';

import { useState } from 'react';
import { ArrowDownRight, ArrowRight, CheckCircle } from '@phosphor-icons/react';
import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import type { TraceRunResult } from '@/types/chronotrace';

interface HeroDeskShowcaseProps {
  activeResult: TraceRunResult;
  onJumpToWorkbench: () => void;
  onRunActivePreset: () => void;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function HeroDeskShowcase({
  activeResult,
  onJumpToWorkbench,
  onRunActivePreset,
}: HeroDeskShowcaseProps) {
  const reduce = useReducedMotion();
  const chain = activeResult.analysis.causalChain;
  const [focusedIdx, setFocusedIdx] = useState<number>(chain.length > 0 ? chain.length - 1 : 0);
  const clampedIdx = Math.min(focusedIdx, Math.max(0, chain.length - 1));
  const selectedSlip = chain[clampedIdx] ?? chain[0];

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="desk border-b border-[var(--color-rule)] py-12 md:py-20"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-4 md:grid-cols-12 md:gap-12 md:px-10">
        {/* Left Editorial Column (5 cols) */}
        <div className="min-w-0 md:col-span-5">
          <h1
            id="hero-heading"
            className="max-w-[16ch] text-[clamp(2.25rem,4.2vw,3.4rem)] font-semibold leading-[1.03] tracking-[-0.03em] text-[var(--color-ink)]"
          >
            Find the commit behind the crash.
          </h1>

          <p className="mt-5 max-w-[46ch] text-[17px] leading-[1.55] text-[var(--color-ink-2)]">
            ChronoTrace packs your full repository, commit diffs, and stack trace into one 4M-token
            SubQ Savant request. No chunking, no missed origin commits.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onJumpToWorkbench}
              className="btn btn-ink text-[15px]"
            >
              <span>Open workbench</span>
              <ArrowDownRight size={17} weight="regular" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onRunActivePreset}
              className="stock-action whitespace-nowrap text-[15px]"
            >
              <span>Run live trace</span>
              <ArrowRight size={16} weight="regular" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-5 text-[14px] text-[var(--color-muted)]">
            Pre-scores 35 diffs with SubQ Snap, then links invariant breaks across history in one pass.
          </p>
        </div>

        {/* Right Interactive Stationery Desk Sheet (7 cols) */}
        <div className="min-w-0 md:col-span-7">
          <div className="relative mx-auto max-w-[680px]">
            {/* Underlying Offset Index Slip Stack (Coral Paper Signature) */}
            <div
              aria-hidden="true"
              className="stock absolute -right-2 -top-3 hidden h-full w-full opacity-60 sm:block"
              style={{ transform: 'rotate(1.4deg)' }}
            />

            {/* Primary Cotton Incident Sheet */}
            <m.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE_OUT }}
              className="stock relative p-6 sm:p-8"
            >
              {/* Letterpress Filter Definition for Authentic Coral Ink Stamp */}
              <svg width="0" height="0" className="absolute" aria-hidden="true">
                <defs>
                  <filter id="coral-press-grain">
                    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.9" />
                  </filter>
                </defs>
              </svg>

              {/* Sheet Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-rule)] pb-5">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[var(--color-muted)]">
                    Incident dossier
                  </div>
                  <div className="mt-1 font-mono text-[15px] font-medium text-[var(--color-print)]">
                    {activeResult.repoName}
                  </div>
                </div>

                {/* Single Settled Coral Ink Verdict Stamp */}
                <div
                  className="coral-stamp"
                  style={{ filter: 'url(#coral-press-grain)' }}
                  aria-label={`Traced ${chain.length} of ${chain.length} causal commits`}
                >
                  Traced {chain.length}/{chain.length}
                </div>
              </div>

              {/* Target Bug Summary */}
              <div className="mt-5">
                <h2 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-print)]">
                  {activeResult.analysis.incidentTitle}
                </h2>
                <p className="mt-2 max-w-[62ch] text-[14px] leading-[1.55] text-[var(--color-ink-2)]">
                  {activeResult.analysis.rootCauseSummary}
                </p>
              </div>

              {/* Interactive Causal Commit Index Slips */}
              <div className="mt-6">
                <div className="mb-2.5 flex items-center justify-between text-[13px] font-medium text-[var(--color-muted)]">
                  <span>Select a causal slip</span>
                  <span className="fig">
                    {(activeResult.packedStats.estimatedTokens / 1000).toFixed(1)}k tokens packed
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-3">
                  {chain.map((node, idx) => {
                    const active = idx === clampedIdx;
                    return (
                      <button
                        key={node.sha}
                        type="button"
                        onClick={() => setFocusedIdx(idx)}
                        className={`flex min-h-[48px] min-w-0 cursor-pointer flex-col items-start rounded-[6px] border p-3 text-left transition-colors ${
                          active
                            ? 'border-[var(--color-ink)] bg-[var(--color-paper)] shadow-[var(--shadow-card)]'
                            : 'border-[var(--color-rule)] bg-[var(--color-cotton)] hover:border-[var(--color-rule-2)]'
                        }`}
                      >
                        <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-1.5">
                          <span className="font-mono text-[12px] font-medium text-[var(--color-print)]">
                            {node.sha}
                          </span>
                          <span
                            className={`text-[12px] font-medium ${
                              active ? 'text-[var(--color-paid)]' : 'text-[var(--color-muted)]'
                            }`}
                          >
                            {node.roleInChain}
                          </span>
                        </div>
                        <span className="mt-1.5 text-[13px] font-medium leading-snug text-[var(--color-ink)]">
                          {node.title}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Slip Detail Note */}
                {selectedSlip && (
                  <div className="mt-3 rounded-[6px] border border-[var(--color-rule)] bg-[var(--color-paper)] p-3.5 text-[13px] leading-[1.5] text-[var(--color-ink-2)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[12px] text-[var(--color-print)]">
                        {selectedSlip.file}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-paid)]">
                        <CheckCircle size={14} weight="regular" aria-hidden="true" />
                        <span>Linked by Savant</span>
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] text-[var(--color-ink-2)]">
                      {selectedSlip.mechanism}
                    </p>
                  </div>
                )}
              </div>
            </m.div>
          </div>
        </div>
      </div>
    </section>
  );
}
