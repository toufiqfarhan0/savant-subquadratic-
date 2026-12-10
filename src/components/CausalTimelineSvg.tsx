'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import type { CausalNode, SnapCommitScore } from '@/types/chronotrace';

interface CausalTimelineSvgProps {
  chain: CausalNode[];
  snapScores: SnapCommitScore[];
  ragFoundShas?: string[];
  invariantBroken: string;
  rootCauseSummary: string;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

function formatCommitDate(dateIso: string): string {
  return Number.isNaN(Date.parse(dateIso)) ? dateIso : dateIso.slice(0, 10);
}

export function CausalTimelineSvg({
  chain,
  snapScores,
  ragFoundShas,
  invariantBroken,
  rootCauseSummary,
}: CausalTimelineSvgProps) {
  const reduce = useReducedMotion();
  const [selectedStep, setSelectedStep] = useState<number>(chain[0]?.step ?? 1);
  const svgNodeRefs = useRef<Array<SVGGElement | null>>([]);
  const mobileBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedIndex = Math.max(
    0,
    chain.findIndex((c) => c.step === selectedStep),
  );
  const selectedNode = chain[selectedIndex] ?? chain[0];

  const nodeCount = Math.max(1, chain.length);
  const svgWidth = 760;
  const paddingX = 95;
  const spanX = svgWidth - paddingX * 2;
  const nodeXs = chain.map((_, idx) =>
    nodeCount === 1 ? svgWidth / 2 : paddingX + (idx / (nodeCount - 1)) * spanX,
  );
  const activeX = nodeXs[selectedIndex] ?? svgWidth / 2;

  const ragMatchedIdx = ragFoundShas
    ? chain.findIndex((node) => ragFoundShas.includes(node.sha))
    : -1;
  const ragSpotlightX = ragMatchedIdx >= 0 ? nodeXs[ragMatchedIdx] ?? null : null;

  function handleStepKeyDown(
    idx: number,
    e: React.KeyboardEvent<Element>,
    refList: Array<Element | null>,
  ) {
    if (chain.length === 0) return;
    let targetIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      targetIdx = (idx + 1) % chain.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      targetIdx = (idx - 1 + chain.length) % chain.length;
    } else if (e.key === 'Home') {
      targetIdx = 0;
    } else if (e.key === 'End') {
      targetIdx = chain.length - 1;
    }
    if (targetIdx !== null) {
      e.preventDefault();
      setSelectedStep(chain[targetIdx]!.step);
      const targetEl = refList[targetIdx];
      if (targetEl && 'focus' in targetEl && typeof targetEl.focus === 'function') {
        (targetEl as { focus: () => void }).focus();
      }
    }
  }

  return (
    <section
      id="workbench-timeline"
      aria-labelledby="causal-chain-heading"
      className="border-b border-[var(--color-rule)]"
    >
      <div className="border-b border-[var(--color-rule)] bg-[var(--color-cotton)] px-5 py-6 md:px-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="causal-chain-heading"
            className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--color-ink)]"
          >
            Causal commit chain
          </h2>
          <span className="coral-stamp">Broken invariant</span>
        </div>
        <p className="mt-2.5 max-w-[65ch] text-[15px] leading-[1.6] text-[var(--color-ink-2)]">
          {rootCauseSummary}
        </p>
        <div
          className="mt-3.5 rounded-[6px] border px-4 py-3 font-mono text-[13px]"
          style={{
            borderColor: 'var(--paid-border)',
            backgroundColor: 'var(--paid-wash)',
            color: 'var(--diff-del-text)',
          }}
        >
          {invariantBroken}
        </div>
      </div>

      {chain.length === 0 ? (
        <div className="border-b border-[var(--color-rule)] bg-[var(--color-paper)] p-6 text-[14px] text-[var(--color-muted)]">
          SubQ Savant returned no causal commit nodes for this trace.
        </div>
      ) : (
        <>
          <div className="hidden border-b border-[var(--color-rule)] bg-[var(--color-paper)] px-6 py-6 sm:block">
            <svg
              viewBox={`0 0 ${svgWidth} 198`}
              className="h-auto w-full"
              aria-label="Interactive timeline of causal commits"
            >
              {ragSpotlightX !== null && (
                <>
                  <rect
                    x={ragSpotlightX - 80}
                    y="72"
                    width="160"
                    height="108"
                    rx="8"
                    fill="var(--paid-wash)"
                    stroke="var(--paid-border)"
                    strokeWidth="1.5"
                    strokeDasharray="5 4"
                  />
                  <text
                    x={ragSpotlightX}
                    y="58"
                    textAnchor="middle"
                    fill="var(--color-paid)"
                    fontSize="12"
                    fontWeight="500"
                  >
                    Top-K RAG window only
                  </text>
                </>
              )}

              <line
                x1="44"
                y1="114"
                x2={svgWidth - 44}
                y2="114"
                stroke="var(--color-rule-2)"
                strokeWidth="1.5"
              />

              {chain.map((node, idx) => {
                if (idx === chain.length - 1) return null;
                const x1 = nodeXs[idx]!;
                const x2 = nodeXs[idx + 1]!;
                const midX = (x1 + x2) / 2;
                const strokeColor =
                  idx === chain.length - 2 ? 'var(--color-paid)' : 'var(--color-ink-2)';
                return (
                  <m.path
                    key={`arc-${node.sha}`}
                    d={`M ${x1} 114 Q ${midX} 28 ${x2} 114`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    initial={reduce ? false : { pathLength: 0, opacity: 0.35 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={
                      reduce ? { duration: 0 } : { duration: 0.4, delay: idx * 0.08, ease: EASE_OUT }
                    }
                  />
                );
              })}

              <m.rect
                initial={false}
                animate={{ x: activeX - 22 }}
                y={92}
                width={44}
                height={44}
                rx={8}
                transition={reduce ? { duration: 0 } : { duration: 0.22, ease: EASE_OUT }}
                fill="none"
                stroke="var(--color-paid)"
                strokeWidth="2"
              />

              {chain.map((node, idx) => {
                const x = nodeXs[idx]!;
                const isSelected = selectedNode?.step === node.step;
                const fillColor =
                  node.roleInChain === 'trigger' ? 'var(--color-paid)' : 'var(--color-board)';

                return (
                  <g
                    key={`${node.sha}-${node.step}`}
                    ref={(el) => {
                      svgNodeRefs.current[idx] = el;
                    }}
                    role="button"
                    tabIndex={isSelected ? 0 : -1}
                    aria-pressed={isSelected}
                    aria-label={`Inspect causal step ${node.step}: ${node.sha} ${node.title}`}
                    className="svg-node-trigger cursor-pointer"
                    onClick={() => setSelectedStep(node.step)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedStep(node.step);
                      } else {
                        handleStepKeyDown(idx, e, svgNodeRefs.current);
                      }
                    }}
                  >
                    <rect x={x - 28} y="86" width="56" height="56" fill="transparent" />
                    <rect
                      x={x - 25}
                      y="89"
                      width="50"
                      height="50"
                      rx="8"
                      fill="none"
                      stroke="var(--color-focus)"
                      strokeWidth="2"
                      className="svg-focus-ring opacity-0"
                    />
                    <rect
                      x={x - 14}
                      y="100"
                      width="28"
                      height="28"
                      rx="6"
                      fill={fillColor}
                      stroke="var(--color-cotton)"
                      strokeWidth="2"
                    />
                    <text
                      x={x}
                      y="119"
                      textAnchor="middle"
                      fill="var(--color-board-type)"
                      fontSize="13"
                      fontWeight="600"
                      fontFamily="var(--font-outlier), monospace"
                    >
                      {node.step}
                    </text>
                    <text
                      x={x}
                      y="152"
                      textAnchor="middle"
                      fill="var(--color-print)"
                      fontSize="12.5"
                      fontWeight="600"
                      fontFamily="var(--font-outlier), monospace"
                    >
                      {node.sha}
                    </text>
                    <text
                      x={x}
                      y="169"
                      textAnchor="middle"
                      fill="var(--color-muted)"
                      fontSize="12"
                      fontWeight="500"
                    >
                      {node.roleInChain} ({Math.round(node.snapSuspicion * 100)}%)
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="divide-y divide-[var(--color-rule)] border-b border-[var(--color-rule)] sm:hidden">
            {chain.map((node, idx) => {
              const isSelected = selectedNode?.step === node.step;
              return (
                <button
                  key={`mob-${node.sha}-${node.step}`}
                  ref={(el) => {
                    mobileBtnRefs.current[idx] = el;
                  }}
                  type="button"
                  aria-pressed={isSelected}
                  data-active={isSelected ? 'true' : 'false'}
                  onClick={() => setSelectedStep(node.step)}
                  onKeyDown={(e) => handleStepKeyDown(idx, e, mobileBtnRefs.current)}
                  className={`flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                    isSelected ? 'bg-[var(--color-cotton)]' : 'bg-[var(--color-paper)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="fig flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[12px] font-semibold"
                      style={{
                        backgroundColor: isSelected ? 'var(--color-paid)' : 'var(--color-board)',
                        color: 'var(--color-board-type)',
                      }}
                    >
                      {node.step}
                    </span>
                    <div>
                      <div className="font-mono text-[13px] font-medium text-[var(--color-ink)]">
                        {node.sha}
                      </div>
                      <div className="text-[12px] font-medium text-[var(--color-muted)]">
                        {node.roleInChain}
                      </div>
                    </div>
                  </div>
                  <span className="fig text-[13px] font-medium text-[var(--color-ink-2)]">
                    {Math.round(node.snapSuspicion * 100)}%
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      <div className="grid grid-cols-1 divide-y divide-[var(--color-rule)] bg-[var(--color-cotton)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <div className="min-w-0 p-5 md:p-7 lg:col-span-7">
          {selectedNode ? (
            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={`detail-${selectedNode.step}-${selectedNode.sha}`}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -4 }}
                transition={reduce ? { duration: 0 } : { duration: 0.18, ease: EASE_OUT }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-medium">
                  <span className="text-[var(--color-paid)]">
                    Step {selectedNode.step}:{' '}
                    <code className="font-mono text-[var(--color-print)]">
                      {selectedNode.sha}
                    </code>{' '}
                    ({selectedNode.roleInChain})
                  </span>
                  <span className="text-[var(--color-muted)]">
                    <span className="font-mono">{formatCommitDate(selectedNode.dateIso)}</span> by{' '}
                    {selectedNode.author}
                  </span>
                </div>
                <h3 className="mt-2.5 text-[18px] font-semibold text-[var(--color-ink)]">
                  {selectedNode.title}
                </h3>
                <div className="mt-1 font-mono text-[13px] text-[var(--color-muted)]">
                  {selectedNode.file}
                </div>
                <p className="mt-2.5 max-w-[65ch] text-[14px] leading-[1.6] text-[var(--color-ink-2)]">
                  {selectedNode.mechanism}
                </p>
                <div
                  className="mt-4 rounded-[6px] border p-3.5 text-[14px] leading-[1.55]"
                  style={{
                    borderColor: 'var(--paid-border)',
                    backgroundColor: 'var(--paid-wash)',
                    color: 'var(--color-print)',
                  }}
                >
                  <span className="font-semibold text-[var(--color-paid)]">Missed by RAG:</span>{' '}
                  {selectedNode.whyRagMissed}
                </div>
              </m.div>
            </AnimatePresence>
          ) : (
            <p className="text-[14px] text-[var(--color-muted)]">No commit details available.</p>
          )}
        </div>

        <div className="min-w-0 bg-[var(--color-paper)] p-5 md:p-7 lg:col-span-5">
          <h3 className="text-[15px] font-semibold text-[var(--color-ink)]">
            Snap suspicion (<code className="font-mono text-[13px]">/v1/systemone</code>)
          </h3>
          {snapScores.length === 0 ? (
            <p className="mt-3 text-[13px] text-[var(--color-muted)]">
              No SubQ Snap pre-triage commit scores returned.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {snapScores.slice(0, 5).map((item, idx) => {
                const pct = Math.round(item.suspicion * 100);
                const isLead = idx === 0;
                return (
                  <div key={item.sha}>
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[12px]">
                      <span className="font-medium text-[var(--color-ink)]">{item.sha}</span>
                      <span
                        className="fig font-semibold"
                        style={{ color: isLead ? 'var(--color-paid)' : 'var(--color-ink-2)' }}
                      >
                        {pct}%
                      </span>
                    </div>
                    <div className="groove h-2.5 w-full overflow-hidden rounded-full p-[1px]">
                      <m.div
                        initial={reduce ? false : { scaleX: 0 }}
                        animate={{ scaleX: Math.max(0.04, pct / 100) }}
                        transition={reduce ? { duration: 0 } : { duration: 0.35, ease: EASE_OUT }}
                        className="h-full w-full origin-left rounded-full"
                        style={{
                          backgroundColor: isLead ? 'var(--color-paid)' : 'var(--color-board)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
