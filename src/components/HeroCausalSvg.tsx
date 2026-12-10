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
    x: 110,
    y: 165,
  },
  {
    id: 'amplifier',
    sha: 'b72e118',
    month: 'Oct 29',
    file: 'retry-worker.ts',
    role: 'Amplifier',
    ragVisible: false,
    summary: 'Raised MAX_BURST_FANOUT from 4 to 24 against a 16-slot connection pool.',
    x: 295,
    y: 115,
  },
  {
    id: 'trigger',
    sha: 'f30d98a',
    month: 'Dec 03',
    file: 'dispatcher.ts',
    role: 'Trigger',
    ragVisible: true,
    summary: 'Added early return on duplicate webhooks before the try/finally release block.',
    x: 485,
    y: 165,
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
        <span className="text-xs tabular-nums text-[var(--accent-amber)]">
          <span className="font-mono">4,194,304</span> token window
        </span>
      </div>

      <div className="surface-inset overflow-hidden p-3">
        <svg
          viewBox="0 0 640 265"
          className="h-auto w-full"
          role="img"
          aria-label="Animated causal commit graph showing Savant connecting three historical commits while Top-K RAG only sees the latest file"
        >
          <defs>
            <radialGradient id="ragBlindSpot" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f87171" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#f87171" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="savantBeam" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8fa3bf" />
              <stop offset="50%" stopColor="#e2b441" />
              <stop offset="100%" stopColor="#4ade80" />
            </linearGradient>
          </defs>

          {/* Subtle instrument horizon rings */}
          <circle
            cx="320"
            cy="155"
            r="175"
            fill="none"
            stroke="rgba(148,174,214,0.08)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
          <circle
            cx="320"
            cy="155"
            r="115"
            fill="none"
            stroke="rgba(148,174,214,0.08)"
            strokeWidth="1"
          />

          {/* Radar sweep subtle arm */}
          <g className="svg-radar-sweep" style={{ transformOrigin: '320px 155px' }}>
            <line
              x1="320"
              y1="155"
              x2="435"
              y2="92"
              stroke="rgba(226,180,65,0.22)"
              strokeWidth="1.5"
            />
          </g>

          {/* Top-K RAG narrow spotlight around Dec trigger only */}
          <ellipse cx="515" cy="165" rx="95" ry="62" fill="url(#ragBlindSpot)" />
          <rect
            x="432"
            y="108"
            width="172"
            height="104"
            rx="10"
            fill="none"
            stroke="#f87171"
            strokeOpacity="0.45"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          <text
            x="518"
            y="98"
            textAnchor="middle"
            fill="#f87171"
            fontSize="11"
            fontFamily="var(--font-mono), monospace"
          >
            Top-K RAG window (misses Sep + Oct)
          </text>

          {/* Chronological baseline */}
          <line x1="56" y1="165" x2="584" y2="165" stroke="rgba(148,174,214,0.2)" strokeWidth="1.5" />

          {/* Savant unified 4M causal beam */}
          <motion.path
            d="M 110 165 C 175 72, 230 75, 295 115 C 365 72, 425 88, 485 165"
            fill="none"
            stroke="url(#savantBeam)"
            strokeWidth="2.5"
            initial={{ pathLength: 0, opacity: 0.3 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.1, ease: [0.23, 1, 0.32, 1] }}
          />
          <path
            d="M 110 165 C 175 72, 230 75, 295 115 C 365 72, 425 88, 485 165"
            fill="none"
            stroke="#e2b441"
            strokeWidth="2"
            className="svg-causal-flow"
          />

          {/* Incident failure node on far right */}
          <line x1="485" y1="165" x2="565" y2="165" stroke="#f87171" strokeWidth="2" />
          <circle cx="565" cy="165" r="8" fill="#f87171" />
          <text
            x="565"
            y="192"
            textAnchor="middle"
            fill="#f87171"
            fontSize="11"
            fontFamily="var(--font-mono), monospace"
          >
            Outage
          </text>

          {/* Interactive commit nodes */}
          {HERO_NODES.map((node) => {
            const isSelected = node.id === active.id;
            const nodeColor = node.ragVisible ? '#4ade80' : '#e2b441';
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
                <circle cx={node.x} cy={node.y} r="24" fill="transparent" />
                {isSelected && (
                  <motion.circle
                    layoutId="hero-node-ring"
                    cx={node.x}
                    cy={node.y}
                    r="20"
                    fill="none"
                    stroke="#e2b441"
                    strokeWidth="1.5"
                    transition={{ type: 'spring', duration: 0.35, bounce: 0 }}
                  />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="11"
                  fill={nodeColor}
                  stroke="#09101e"
                  strokeWidth="3"
                />
                <text
                  x={node.x}
                  y={node.y + 30}
                  textAnchor="middle"
                  fill="#edf2fa"
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono), monospace"
                >
                  {node.sha}
                </text>
                <text
                  x={node.x}
                  y={node.y + 46}
                  textAnchor="middle"
                  fill="#8fa3bf"
                  fontSize="11"
                >
                  {node.month} ({node.role})
                </text>
              </g>
            );
          })}

          {/* Savant single-request scope bracket */}
          <path d="M 64 232 L 64 242 L 576 242 L 576 232" fill="none" stroke="#4ade80" strokeOpacity="0.5" strokeWidth="1.2" />
          <text
            x="320"
            y="257"
            textAnchor="middle"
            fill="#4ade80"
            fontSize="11"
            fontFamily="var(--font-mono), monospace"
          >
            SubQ Savant 1.4 ingests entire history + diffs in 1 request
          </text>
        </svg>
      </div>

      {/* Smooth node inspector readout */}
      <div className="mt-3 min-h-[72px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 4, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -4, filter: 'blur(4px)' }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="surface-inset flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="font-semibold text-[var(--accent-amber)]">{active.sha}</span>
                <span className="text-[var(--ink-secondary)]">{active.file}</span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{active.summary}</p>
            </div>
            <span
              className={`shrink-0 self-start rounded-[6px] px-2.5 py-1 text-xs font-medium sm:self-center ${
                active.ragVisible ? 'badge-green' : 'badge-red'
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
