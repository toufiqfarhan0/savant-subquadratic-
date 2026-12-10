'use client';

import { motion } from 'motion/react';

export function ArchitectureProofSection() {
  return (
    <section
      id="rag-proof"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12"
      aria-label="Why chunked RAG fails and how Savant plus Snap works"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Animated SVG Comparison: Chunked RAG vs SubQ Dual Engine */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
          className="surface-panel min-w-0 p-5 sm:p-6 lg:col-span-7"
        >
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Why chunked vector RAG misses multi-commit regressions
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Top-K retrieval matches keywords in the error message. Historical commits that toggle a
            config flag or raise queue fanout share zero vocabulary with the crash stack trace.
          </p>

          <div className="surface-inset mt-4 overflow-hidden p-3">
            <svg
              viewBox="0 0 640 235"
              className="h-auto w-full"
              role="img"
              aria-label="Architecture diagram comparing Top-K chunked RAG blind spots against SubQ Snap plus SubQ Savant 4M single-request context"
            >
              {/* Track 1: Chunked RAG */}
              <text x="16" y="26" fill="#f87171" fontSize="12" fontWeight="600">
                Chunked BM25 / Vector RAG (512-token shards)
              </text>
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const x = 16 + i * 68;
                const hit = i === 4;
                return (
                  <g key={`shard-${i}`}>
                    <rect
                      x={x}
                      y="38"
                      width="56"
                      height="32"
                      rx="6"
                      fill={hit ? 'rgba(248,113,113,0.18)' : 'rgba(148,174,214,0.08)'}
                      stroke={hit ? '#f87171' : 'rgba(148,174,214,0.2)'}
                    />
                    <text
                      x={x + 28}
                      y="58"
                      textAnchor="middle"
                      fill={hit ? '#f87171' : '#8fa3bf'}
                      fontSize="10"
                      fontFamily="var(--font-mono), monospace"
                    >
                      {hit ? 'Dec hit' : `chunk ${i + 1}`}
                    </text>
                  </g>
                );
              })}
              <path d="M 424 54 L 478 54" stroke="#f87171" strokeWidth="1.5" strokeDasharray="3 3" />
              <rect x="484" y="36" width="140" height="36" rx="8" fill="rgba(248,113,113,0.12)" stroke="#f87171" strokeOpacity="0.45" />
              <text x="554" y="58" textAnchor="middle" fill="#f87171" fontSize="11" fontWeight="600">
                Partial symptom only
              </text>

              {/* Divider */}
              <line x1="16" y1="96" x2="624" y2="96" stroke="rgba(148,174,214,0.14)" strokeWidth="1" />

              {/* Track 2: SubQ Snap + Savant Dual Engine */}
              <text x="16" y="122" fill="#4ade80" fontSize="12" fontWeight="600">
                ChronoTrace: SubQ Snap 1.3 + SubQ Savant 1.4 (4M single context)
              </text>

              {/* Left box: Packed Repo + Git History */}
              <rect x="16" y="138" width="144" height="72" rx="8" fill="#0e1729" stroke="rgba(148,174,214,0.28)" />
              <text x="88" y="164" textAnchor="middle" fill="#edf2fa" fontSize="11" fontWeight="600">
                Full Repo + Diffs
              </text>
              <text x="88" y="182" textAnchor="middle" fill="#8fa3bf" fontSize="10" fontFamily="var(--font-mono), monospace">
                up to 3.5M tokens
              </text>
              <text x="88" y="197" textAnchor="middle" fill="#e2b441" fontSize="10" fontFamily="var(--font-mono), monospace">
                0 chunking
              </text>

              {/* Animated flow into Snap + Savant */}
              <path d="M 160 156 C 195 156, 200 148, 232 148" fill="none" stroke="#e2b441" strokeWidth="2" className="svg-causal-flow" />
              <path d="M 160 190 C 195 190, 200 198, 232 198" fill="none" stroke="#4ade80" strokeWidth="2" className="svg-causal-flow" />

              {/* Snap box */}
              <rect x="234" y="130" width="176" height="36" rx="8" fill="rgba(226,180,65,0.12)" stroke="#e2b441" strokeOpacity="0.6" />
              <text x="322" y="152" textAnchor="middle" fill="#e2b441" fontSize="11" fontWeight="600" fontFamily="var(--font-mono), monospace">
                Snap /v1/systemone
              </text>

              {/* Savant box */}
              <rect x="234" y="178" width="176" height="40" rx="8" fill="rgba(74,222,128,0.12)" stroke="#4ade80" strokeOpacity="0.6" />
              <text x="322" y="202" textAnchor="middle" fill="#4ade80" fontSize="11" fontWeight="600" fontFamily="var(--font-mono), monospace">
                Savant /v1/responses
              </text>

              {/* Converging beam to Causal Chain Output */}
              <path d="M 410 148 C 446 148, 446 174, 482 174" fill="none" stroke="#e2b441" strokeWidth="2" className="svg-causal-flow" />
              <path d="M 410 198 C 446 198, 446 174, 482 174" fill="none" stroke="#4ade80" strokeWidth="2" className="svg-causal-flow" />

              <rect x="484" y="144" width="140" height="60" rx="8" fill="#142038" stroke="#4ade80" strokeOpacity="0.65" />
              <text x="554" y="169" textAnchor="middle" fill="#edf2fa" fontSize="11" fontWeight="600">
                Causal Chain + Fix
              </text>
              <text x="554" y="187" textAnchor="middle" fill="#4ade80" fontSize="10" fontFamily="var(--font-mono), monospace">
                + cached follow-up
              </text>
            </svg>
          </div>
        </motion.div>

        {/* Architecture cards (right column, clean non-nested layout) */}
        <motion.div
          id="architecture"
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.35, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
          className="surface-panel flex min-w-0 flex-col justify-between gap-4 p-5 sm:p-6 lg:col-span-5"
        >
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              Built around Subquadratic APIs
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Each SubQ model handles the workload its attention architecture was designed for.
            </p>
          </div>

          <dl className="space-y-4">
            <div className="border-t border-[var(--border-subtle)] pt-3">
              <dt className="flex items-center justify-between text-sm font-semibold text-[var(--ink-primary)]">
                <span>SubQ Snap 1.3 pre-triage</span>
                <span className="text-xs text-[var(--accent-amber)]">
                  <span className="font-mono">384K</span> window
                </span>
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Scores up to 35 commit diffs concurrently via <code className="font-mono text-[var(--ink-primary)]">/v1/systemone</code>, producing calibrated suspicion probabilities before global synthesis.
              </dd>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3">
              <dt className="flex items-center justify-between text-sm font-semibold text-[var(--ink-primary)]">
                <span>SubQ Savant 1.4 global synthesis</span>
                <span className="text-xs text-[var(--signal-green)]">
                  <span className="font-mono">4M</span> window
                </span>
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Reads the entire repo, commit history, Snap priors, and stack trace in one <code className="font-mono text-[var(--ink-primary)]">/v1/responses</code> call with strict JSON schema output.
              </dd>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3">
              <dt className="flex items-center justify-between text-sm font-semibold text-[var(--ink-primary)]">
                <span>Stateful follow-up caching</span>
                <span className="text-xs text-[var(--signal-green)]">
                  <span className="font-mono">$0.01 / 1M</span> cached
                </span>
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Follow-up questions chain via <code className="font-mono text-[var(--ink-primary)]">previous_response_id</code> so Savant answers against server-held repo state without re-uploading.
              </dd>
            </div>
          </dl>
        </motion.div>
      </div>
    </section>
  );
}
