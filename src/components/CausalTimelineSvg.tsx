'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import type { CausalNode, SnapCommitScore } from '@/types/chronotrace';

interface CausalTimelineSvgProps {
  chain: CausalNode[];
  snapScores: SnapCommitScore[];
  invariantBroken: string;
  rootCauseSummary: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function CausalTimelineSvg({
  chain,
  snapScores,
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
  const lastX = nodeXs[nodeXs.length - 1] ?? svgWidth - paddingX;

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
      aria-labelledby="causal-chain-heading"
      className="border-b-2 border-[var(--color-rule)]"
    >
      {/* Band Header + Broken Invariant Banner */}
      <div className="border-b-2 border-[var(--color-rule)] px-4 py-5 md:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="causal-chain-heading" className="text-xl text-[var(--color-ink)]">
            Causal commit chain
          </h2>
          <span className="border-2 border-[var(--color-crt-r)] bg-[var(--diff-del-bg)] px-2 py-0.5 text-xs font-bold text-[var(--diff-del-text)]">
            Broken invariant
          </span>
        </div>
        <p className="mt-2 max-w-[68ch] text-sm text-[var(--color-ink-2)]">
          {rootCauseSummary}
        </p>
        <div className="mt-3 border-2 border-[var(--color-crt-r)] bg-[var(--diff-del-bg)] px-3.5 py-2.5 font-mono text-xs text-[var(--diff-del-text)]">
          {invariantBroken}
        </div>
      </div>

      {/* Desktop CRT Screen Causal Graph (>= 640px) */}
      <div className="crt hidden border-b-2 border-[var(--color-rule)] bg-[var(--color-paper)] px-6 py-5 sm:block">
        <svg
          viewBox={`0 0 ${svgWidth} 198`}
          className="h-auto w-full"
          aria-label="Interactive timeline of causal commits"
        >
          {/* Top-K RAG narrow spotlight around Trigger commit only */}
          <rect
            x={lastX - 78}
            y="72"
            width="156"
            height="108"
            rx="4"
            fill="var(--diff-del-bg)"
            stroke="var(--color-crt-r)"
            strokeWidth="1.8"
            strokeDasharray="5 4"
          />
          <text
            x={lastX}
            y="60"
            textAnchor="middle"
            fill="var(--color-crt-r)"
            fontSize="12"
            fontWeight="700"
          >
            Top-K RAG window only
          </text>

          {/* Horizontal baseline */}
          <line
            x1="44"
            y1="114"
            x2={svgWidth - 44}
            y2="114"
            stroke="var(--color-rule)"
            strokeWidth="2"
          />

          {/* Savant unified Ember & Acid Bezier links */}
          {chain.map((node, idx) => {
            if (idx === chain.length - 1) return null;
            const x1 = nodeXs[idx]!;
            const x2 = nodeXs[idx + 1]!;
            const midX = (x1 + x2) / 2;
            const strokeColor = idx % 2 === 0 ? 'var(--color-accent)' : 'var(--color-accent-2)';
            return (
              <m.path
                key={`arc-${node.sha}`}
                d={`M ${x1} 114 Q ${midX} 28 ${x2} 114`}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2.6"
                strokeLinecap="square"
                initial={reduce ? false : { pathLength: 0, opacity: 0.35 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={
                  reduce ? { duration: 0 } : { duration: 0.35, delay: idx * 0.08, ease: EASE_OUT }
                }
              />
            );
          })}

          {/* Single persistent Acid selection box */}
          {chain.length > 0 && (
            <m.rect
              initial={false}
              animate={{ x: activeX - 22 }}
              y={92}
              width={44}
              height={44}
              rx={4}
              transition={reduce ? { duration: 0 } : { duration: 0.2, ease: EASE_OUT }}
              fill="none"
              stroke="var(--color-accent-2)"
              strokeWidth="2"
            />
          )}

          {/* Interactive commit nodes */}
          {chain.map((node, idx) => {
            const x = nodeXs[idx]!;
            const isSelected = selectedNode?.step === node.step;
            const fillColor =
              node.roleInChain === 'origin'
                ? 'var(--color-ink-2)'
                : node.roleInChain === 'amplifier'
                  ? 'var(--color-accent)'
                  : 'var(--color-accent-2)';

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
                  rx="4"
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
                  rx="2"
                  fill={fillColor}
                  stroke="var(--color-paper)"
                  strokeWidth="2"
                />
                <text
                  x={x}
                  y="119"
                  textAnchor="middle"
                  fill="var(--color-accent-ink)"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.step}
                </text>
                <text
                  x={x}
                  y="151"
                  textAnchor="middle"
                  fill="var(--color-ink)"
                  fontSize="12.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.sha}
                </text>
                <text
                  x={x}
                  y="169"
                  textAnchor="middle"
                  fill="var(--color-muted)"
                  fontSize="12"
                  fontWeight="700"
                >
                  {node.roleInChain} ({Math.round(node.snapSuspicion * 100)}%)
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Mobile Vertical Causal Step Menu (< 640px) */}
      <div className="divide-y divide-[var(--color-rule)] border-b-2 border-[var(--color-rule)] sm:hidden">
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
              className="arcade-cursor-row flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center font-mono text-xs font-bold"
                  style={{
                    backgroundColor: isSelected ? 'var(--color-paper)' : 'var(--color-accent-2)',
                    color: isSelected ? 'var(--color-ink)' : 'var(--color-accent-ink)',
                  }}
                >
                  {node.step}
                </span>
                <div>
                  <div className="font-mono text-xs font-bold">{node.sha}</div>
                  <div className="text-xs font-bold">{node.roleInChain}</div>
                </div>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums">
                {Math.round(node.snapSuspicion * 100)}%
              </span>
            </button>
          );
        })}
      </div>

      {/* Inspector Well + Snap Radar Split */}
      <div className="grid grid-cols-1 divide-y-2 divide-[var(--color-rule)] lg:grid-cols-12 lg:divide-x-2 lg:divide-y-0">
        <div className="min-w-0 p-4 md:p-6 lg:col-span-7">
          <AnimatePresence mode="wait" initial={false}>
            {selectedNode && (
              <m.div
                key={`detail-${selectedNode.step}-${selectedNode.sha}`}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -4 }}
                transition={reduce ? { duration: 0 } : { duration: 0.16, ease: EASE_OUT }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                  <span className="text-[var(--color-accent)]">
                    Step {selectedNode.step}:{' '}
                    <code className="font-mono text-[var(--color-accent-2)]">
                      {selectedNode.sha}
                    </code>{' '}
                    ({selectedNode.roleInChain})
                  </span>
                  <span className="text-[var(--color-muted)]">
                    <span className="font-mono">{selectedNode.dateIso.slice(0, 10)}</span> by{' '}
                    {selectedNode.author}
                  </span>
                </div>
                <h3 className="mt-2 text-base text-[var(--color-ink)]">{selectedNode.title}</h3>
                <div className="mt-1 font-mono text-xs text-[var(--color-accent-2)]">
                  {selectedNode.file}
                </div>
                <p className="mt-2 max-w-[65ch] text-sm text-[var(--color-ink-2)]">
                  {selectedNode.mechanism}
                </p>
                <div className="mt-3 border-2 border-[var(--color-crt-r)] bg-[var(--diff-del-bg)] p-3 text-sm text-[var(--color-ink)]">
                  <span className="font-bold text-[var(--color-crt-r)]">Missed by RAG:</span>{' '}
                  {selectedNode.whyRagMissed}
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </div>

        <div className="min-w-0 bg-[var(--color-paper-2)] p-4 md:p-6 lg:col-span-5">
          <h3 className="text-sm font-bold text-[var(--color-ink)]">
            Snap suspicion (<code className="font-mono text-xs">/v1/systemone</code>)
          </h3>
          <div className="mt-3 space-y-3">
            {snapScores.slice(0, 5).map((item, idx) => {
              const pct = Math.round(item.suspicion * 100);
              const isHigh = pct >= 70;
              const barColor =
                idx === 0
                  ? 'var(--color-accent-2)'
                  : isHigh
                    ? 'var(--color-accent)'
                    : 'var(--color-muted)';
              return (
                <div key={item.sha}>
                  <div className="mb-1 flex items-center justify-between font-mono text-xs tabular-nums">
                    <span className="font-semibold text-[var(--color-ink)]">{item.sha}</span>
                    <span style={{ color: barColor }} className="font-bold">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden border border-[var(--color-rule)] bg-[var(--color-paper)]">
                    <m.div
                      initial={reduce ? false : { scaleX: 0 }}
                      animate={{ scaleX: Math.max(0.04, pct / 100) }}
                      transition={reduce ? { duration: 0 } : { duration: 0.3, ease: EASE_OUT }}
                      className="h-full w-full origin-left"
                      style={{ backgroundColor: barColor }}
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
