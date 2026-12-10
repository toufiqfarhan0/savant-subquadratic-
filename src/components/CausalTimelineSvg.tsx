'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { CausalNode, SnapCommitScore } from '@/types/chronotrace';

interface CausalTimelineSvgProps {
  chain: CausalNode[];
  snapScores: SnapCommitScore[];
  invariantBroken: string;
  rootCauseSummary: string;
}

export function CausalTimelineSvg({
  chain,
  snapScores,
  invariantBroken,
  rootCauseSummary,
}: CausalTimelineSvgProps) {
  const [selectedStep, setSelectedStep] = useState<number>(chain[0]?.step ?? 1);
  const selectedNode = chain.find((c) => c.step === selectedStep) ?? chain[0];

  const nodeCount = Math.max(1, chain.length);
  const svgWidth = 760;
  const paddingX = 95;
  const spanX = svgWidth - paddingX * 2;

  return (
    <section className="surface-panel p-5 sm:p-6" aria-label="Causal commit timeline graph">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Multi-commit causal chain
          </h2>
          <p className="mt-1 max-w-[75ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
            {rootCauseSummary}
          </p>
        </div>
        <span className="badge-red-outline shrink-0 self-start rounded-[5px] px-2.5 py-1 text-xs font-medium">
          Broken invariant
        </span>
      </div>

      <div className="surface-inset-red mb-4 px-3.5 py-2.5 font-mono text-xs text-[var(--signal-red)]">
        {invariantBroken}
      </div>

      <div className="surface-inset overflow-x-auto p-3">
        <svg
          viewBox={`0 0 ${svgWidth} 190`}
          className="h-44 w-full min-w-[600px]"
          aria-label="Interactive timeline of causal commits"
        >
          <line
            x1="40"
            y1="112"
            x2={svgWidth - 40}
            y2="112"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
          />

          {chain.map((node, idx) => {
            if (idx === chain.length - 1) return null;
            const x1 = paddingX + (nodeCount === 1 ? spanX / 2 : (idx / (nodeCount - 1)) * spanX);
            const x2 = paddingX + ((idx + 1) / Math.max(1, nodeCount - 1)) * spanX;
            const midX = (x1 + x2) / 2;
            return (
              <motion.path
                key={`arc-${node.sha}`}
                d={`M ${x1} 112 Q ${midX} 34 ${x2} 112`}
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.35 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.55, delay: idx * 0.12, ease: [0.22, 1, 0.36, 1] }}
              />
            );
          })}

          {chain.map((node, idx) => {
            const x =
              nodeCount === 1 ? svgWidth / 2 : paddingX + (idx / (nodeCount - 1)) * spanX;
            const isSelected = selectedNode?.step === node.step;
            const fillColor =
              node.roleInChain === 'origin'
                ? 'var(--ink-secondary)'
                : node.roleInChain === 'amplifier'
                  ? 'var(--accent-primary)'
                  : 'var(--signal-red)';

            return (
              <g
                key={`${node.sha}-${node.step}`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`Inspect causal step ${node.step}: ${node.sha} ${node.title}`}
                className="cursor-pointer focus:outline-none"
                onClick={() => setSelectedStep(node.step)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedStep(node.step);
                  }
                }}
              >
                <circle cx={x} cy="112" r="24" fill="transparent" />
                {isSelected && (
                  <motion.circle
                    layoutId="workbench-node-ring"
                    cx={x}
                    cy="112"
                    r="20"
                    fill="none"
                    stroke="var(--ink-primary)"
                    strokeWidth="1.5"
                    transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                  />
                )}
                <circle
                  cx={x}
                  cy="112"
                  r="12.5"
                  fill={fillColor}
                  stroke="var(--bg-inset)"
                  strokeWidth="2.5"
                />
                <text
                  x={x}
                  y="116"
                  textAnchor="middle"
                  fill="var(--ink-on-accent)"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.step}
                </text>
                <text
                  x={x}
                  y="147"
                  textAnchor="middle"
                  fill="var(--ink-primary)"
                  fontSize="12"
                  fontWeight="500"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.sha}
                </text>
                <text
                  x={x}
                  y="165"
                  textAnchor="middle"
                  fill="var(--ink-muted)"
                  fontSize="11"
                >
                  {node.roleInChain} ({Math.round(node.snapSuspicion * 100)}%)
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="surface-inset min-w-0 p-4 lg:col-span-7">
          <AnimatePresence mode="wait" initial={false}>
            {selectedNode && (
              <motion.div
                key={`detail-${selectedNode.step}-${selectedNode.sha}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                    Step {selectedNode.step}: {selectedNode.sha} ({selectedNode.roleInChain})
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">
                    <span className="font-mono">{selectedNode.dateIso.slice(0, 10)}</span> by{' '}
                    {selectedNode.author}
                  </span>
                </div>
                <div className="text-sm font-semibold text-[var(--ink-primary)]">
                  {selectedNode.title}
                </div>
                <div className="mt-1 font-mono text-xs text-[var(--signal-green)]">
                  {selectedNode.file}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {selectedNode.mechanism}
                </p>
                <div className="alert-red mt-3 rounded-[6px] p-3 text-xs leading-relaxed text-[var(--ink-primary)]">
                  <span className="font-semibold text-[var(--signal-red)]">
                    Why RAG missed:
                  </span>{' '}
                  {selectedNode.whyRagMissed}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="surface-inset min-w-0 p-4 lg:col-span-5">
          <div className="mb-3 text-xs font-semibold text-[var(--ink-primary)]">
            SubQ Snap commit suspicion radar (<span className="font-mono">/v1/systemone</span>)
          </div>
          <div className="space-y-3">
            {snapScores.slice(0, 5).map((item) => {
              const pct = Math.round(item.suspicion * 100);
              return (
                <div key={item.sha}>
                  <div className="mb-1 flex items-center justify-between font-mono text-xs tabular-nums">
                    <span className="text-[var(--ink-primary)]">{item.sha}</span>
                    <span
                      className={
                        pct >= 70
                          ? 'font-medium text-[var(--accent-primary)]'
                          : 'text-[var(--ink-muted)]'
                      }
                    >
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-panel)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(4, pct)}%` }}
                      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                      className={`h-full rounded-full ${
                        pct >= 70 ? 'bg-[var(--accent-primary)]' : 'bg-[var(--ink-muted)]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
