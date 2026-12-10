'use client';

import { DownloadSimple } from '@phosphor-icons/react';
import { motion, useScroll, useSpring } from 'motion/react';
import type { TraceRunResult } from '@/types/chronotrace';

interface NavbarProps {
  subqOnline: boolean;
  demoOnly: boolean;
  onToggleDemoOnly: (next: boolean) => void;
  traceResult: TraceRunResult | null;
}

export function Navbar({
  subqOnline,
  demoOnly,
  onToggleDemoOnly,
  traceResult,
}: NavbarProps) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  function handleExportMarkdown() {
    if (!traceResult) return;
    const lines = [
      `# ChronoTrace Postmortem: ${traceResult.analysis.incidentTitle}`,
      `Repository: ${traceResult.repoName}`,
      `Execution Mode: ${traceResult.mode}`,
      `Packed Context: ${traceResult.packedStats.estimatedTokens.toLocaleString()} tokens (${traceResult.packedStats.includedCommitsCount} commits)`,
      `Invariant Broken: ${traceResult.analysis.invariantBroken}`,
      '',
      '## Root Cause Summary',
      traceResult.analysis.rootCauseSummary,
      '',
      '## Multi-Commit Causal Chain',
      ...traceResult.analysis.causalChain.map(
        (node) =>
          `${node.step}. [${node.roleInChain}] ${node.sha} (${node.file}) - ${node.title}\n   Mechanism: ${node.mechanism}\n   Why RAG missed: ${node.whyRagMissed}`,
      ),
      '',
      '## RAG Baseline Comparison',
      traceResult.ragBaseline.explanation,
      '',
      '## Fix Patch',
      '```diff',
      traceResult.analysis.patch.unifiedDiff,
      '```',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronotrace-${traceResult.presetId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <header className="site-header sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <a href="#top" className="flex min-h-[44px] items-center gap-2.5 text-[var(--ink-primary)]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
              <svg width="18" height="18" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path
                  d="M6.5 21.5 C11 11.5, 19 20.5, 25.5 10.5"
                  stroke="var(--ink-primary)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="7" cy="21" r="2.4" fill="var(--ink-muted)" />
                <circle cx="16" cy="16" r="2.6" fill="var(--accent-primary)" />
                <circle cx="25" cy="11" r="2.4" fill="var(--signal-red)" />
              </svg>
            </span>
            <span className="whitespace-nowrap text-[15px] font-semibold tracking-[-0.02em]">
              ChronoTrace
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
            <a
              href="#rag-proof"
              className="whitespace-nowrap text-sm text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--ink-primary)]"
            >
              Why RAG misses
            </a>
            <a
              href="#architecture"
              className="whitespace-nowrap text-sm text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--ink-primary)]"
            >
              Savant engine
            </a>
            <a
              href="#workbench"
              className="whitespace-nowrap text-sm text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--ink-primary)]"
            >
              Workbench
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className="hidden min-h-[38px] items-center gap-2 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-medium text-[var(--ink-secondary)] sm:inline-flex"
            title={subqOnline ? 'Server SUBQ_API_KEY configured' : 'Running with pre-cached demo replays'}
          >
            <svg width="7" height="7" viewBox="0 0 8 8" aria-hidden="true">
              <circle
                cx="4"
                cy="4"
                r="4"
                fill={subqOnline ? 'var(--signal-green)' : 'var(--signal-amber)'}
              />
            </svg>
            <span className="whitespace-nowrap">{subqOnline ? 'SubQ live' : 'Replay ready'}</span>
          </span>

          <div
            className="relative flex items-center rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5"
            role="group"
            aria-label="Execution mode"
          >
            {[
              { key: 'live', label: 'Live SubQ', value: false },
              { key: 'replay', label: 'Replay', value: true },
            ].map((item) => {
              const active = demoOnly === item.value;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onToggleDemoOnly(item.value)}
                  className={`btn-tactile relative z-10 min-h-[44px] whitespace-nowrap rounded-[6px] px-3 text-xs font-medium lg:min-h-[36px] ${
                    active ? 'text-[var(--ink-on-accent)]' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-mode-pill"
                      transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                      className="absolute inset-0 -z-10 rounded-[6px] bg-[var(--ink-btn)]"
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>

          {traceResult && (
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="btn-tactile hover-border inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 text-xs font-medium text-[var(--ink-primary)] lg:min-h-[38px]"
            >
              <DownloadSimple size={15} weight="regular" aria-hidden="true" />
              <span className="hidden sm:inline">Export report</span>
            </button>
          )}
        </div>
      </div>

      <motion.div
        style={{ scaleX, transformOrigin: '0% 50%' }}
        className="h-[2px] w-full bg-[var(--accent-primary)]"
        aria-hidden="true"
      />
    </header>
  );
}
