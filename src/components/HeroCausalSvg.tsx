'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface HeroCommitNode {
  id: string;
  sha: string;
  month: string;
  file: string;
  role: string;
  ragVisible: boolean;
  summary: string;
  x: number;
  y: number;
}

const HERO_NODES: HeroCommitNode[] = [
  {
    id: 'origin',
    sha: '9a41c02',
    month: 'Sep 18',
    file: 'runtime-flags.ts',
    role: 'Origin',
    ragVisible: false,
    summary: 'Disabled strictCleanupGuard during database migration. Zero mention of webhook errors.',
    x: 105,
    y: 162,
  },
  {
    id: 'amplifier',
    sha: 'b72e118',
    month: 'Oct 29',
    file: 'retry-worker.ts',
    role: 'Amplifier',
    ragVisible: false,
    summary: 'Raised MAX_BURST_FANOUT from 4 to 24 against a 16-slot connection pool.',
    x: 292,
    y: 112,
  },
  {
    id: 'trigger',
    sha: 'f30d98a',
    month: 'Dec 03',
    file: 'dispatcher.ts',
    role: 'Trigger',
    ragVisible: true,
    summary: 'Added early return on duplicate webhooks before the try/finally release block.',
    x: 478,
    y: 162,
  },
];

export function HeroCausalSvg() {
  const [activeId, setActiveId] = useState<string>('amplifier');
  const active = HERO_NODES.find((n) => n.id === activeId) ?? HERO_NODES[1]!;

  return (
    <div className="surface-panel p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-medium text-[var(--ink-primary)]">
          Single-request 4M-token causal graph vs. Top-K RAG spotlight
        </div>
        <span className="text-xs tabular-nums text-[var(--ink-secondary)]">
          <span className="font-mono font-medium text-[var(--accent-primary)]">4,194,304</span>{' '}
          token window
        </span>
      </div>

      <div className="surface-inset overflow-hidden p-3">
        <svg
          viewBox="0 0 640 258"
          className="h-auto w-full"
          aria-label="Causal commit graph showing Savant connecting three historical commits while Top-K RAG sees only the latest commit"
        >
          {/* Top-K RAG narrow retrieval box around Dec trigger only */}
          <rect
            x="426"
            y="102"
            width="174"
            height="108"
            rx="8"
            fill="var(--signal-red-soft)"
            stroke="var(--signal-red)"
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          <text
            x="500"
            y="92"
            textAnchor="middle"
            fill="var(--signal-red)"
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-mono), monospace"
          >
            Top-K RAG (misses Sep + Oct)
          </text>

          {/* Subtle vertical timeline ticks */}
          {[105, 292, 478, 566].map((tx) => (
            <line
              key={tx}
              x1={tx}
              y1="62"
              x2={tx}
              y2="162"
              stroke="var(--border-subtle)"
              strokeWidth="1"
              strokeDasharray="2 3"
            />
          ))}

          {/* Chronological baseline */}
          <line x1="56" y1="162" x2="584" y2="162" stroke="var(--border-strong)" strokeWidth="1.5" />

          {/* Savant unified causal curve with signal pulse on selection */}
          <motion.path
            key={`curve-${active.id}`}
            d="M 105 162 C 172 72, 228 74, 292 112 C 362 72, 422 86, 478 162"
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2.4"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.35 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Trigger to Outage edge */}
          <line x1="478" y1="162" x2="566" y2="162" stroke="var(--signal-red)" strokeWidth="2" />
          <circle
            cx="566"
            cy="162"
            r="7.5"
            fill="var(--signal-red)"
            stroke="var(--bg-inset)"
            strokeWidth="2.5"
          />
          <text
            x="566"
            y="188"
            textAnchor="middle"
            fill="var(--signal-red)"
            fontSize="11"
            fontWeight="500"
            fontFamily="var(--font-mono), monospace"
          >
            Outage
          </text>

          {/* Interactive commit nodes */}
          {HERO_NODES.map((node) => {
            const isSelected = node.id === active.id;
            const nodeColor = node.ragVisible ? 'var(--signal-green)' : 'var(--accent-primary)';
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`Inspect ${node.sha} ${node.file}`}
                className="cursor-pointer focus:outline-none"
                onClick={() => setActiveId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveId(node.id);
                  }
                }}
              >
                <circle cx={node.x} cy={node.y} r="30" fill="transparent" />
                {isSelected && (
                  <motion.circle
                    layoutId="hero-node-ring"
                    cx={node.x}
                    cy={node.y}
                    r="18"
                    fill="none"
                    stroke="var(--ink-primary)"
                    strokeWidth="1.5"
                    transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                  />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="9.5"
                  fill={nodeColor}
                  stroke="var(--bg-inset)"
                  strokeWidth="2.5"
                />
                <text
                  x={node.x}
                  y={node.y + 29}
                  textAnchor="middle"
                  fill="var(--ink-primary)"
                  fontSize="11.5"
                  fontWeight="500"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.sha}
                </text>
                <text
                  x={node.x}
                  y={node.y + 44}
                  textAnchor="middle"
                  fill="var(--ink-muted)"
                  fontSize="11"
                >
                  {node.month} ({node.role})
                </text>
              </g>
            );
          })}

          {/* Savant single-request bracket */}
          <path
            d="M 64 226 L 64 235 L 576 235 L 576 226"
            fill="none"
            stroke="var(--accent-primary)"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <text
            x="320"
            y="251"
            textAnchor="middle"
            fill="var(--accent-primary)"
            fontSize="11"
            fontWeight="500"
            fontFamily="var(--font-mono), monospace"
          >
            SubQ Savant 1.4 ingests entire history and diffs in one request
          </text>
        </svg>
      </div>

      <div className="mt-3 min-h-[68px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="surface-inset flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="font-medium text-[var(--accent-primary)]">{active.sha}</span>
                <span className="text-[var(--ink-secondary)]">{active.file}</span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{active.summary}</p>
            </div>
            <span
              className={`shrink-0 self-start rounded-[5px] px-2.5 py-1 text-xs font-medium sm:self-center ${
                active.ragVisible ? 'badge-green-outline' : 'badge-red-outline'
              }`}
            >
              {active.ragVisible ? 'Visible to RAG' : 'Invisible to RAG'}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
