'use client';

import Image from 'next/image';
import { motion } from 'motion/react';

export function ArchitectureProofSection() {
  return (
    <section
      id="rag-proof"
      className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6 lg:py-12"
      aria-label="Why chunked RAG fails and how Savant plus Snap works"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
          className="surface-panel min-w-0 p-5 sm:p-6 lg:col-span-7"
        >
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
            Why chunked vector RAG misses multi-commit regressions
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Top-K retrieval matches crash keywords. Earlier commits that toggle flags or raise queue
            limits share no vocabulary with the trace.
          </p>

          <div className="surface-inset mt-4 overflow-hidden p-3">
            <svg
              viewBox="0 0 640 232"
              className="h-auto w-full"
              role="img"
              aria-label="Architecture diagram comparing Top-K chunked RAG blind spots against SubQ Snap plus SubQ Savant 4M single-request context"
            >
              {/* Track 1: Chunked RAG */}
              <text x="16" y="25" fill="var(--signal-red)" fontSize="11.5" fontWeight="600">
                Chunked BM25 / Vector RAG (512-token shards)
              </text>
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const x = 16 + i * 68;
                const hit = i === 4;
                return (
                  <g key={`shard-${i}`}>
                    <rect
                      x={x}
                      y="37"
                      width="56"
                      height="32"
                      rx="5"
                      fill={hit ? 'var(--signal-red-soft)' : 'var(--bg-panel)'}
                      stroke={hit ? 'var(--signal-red)' : 'var(--border-strong)'}
                      strokeWidth="1"
                    />
                    <text
                      x={x + 28}
                      y="57"
                      textAnchor="middle"
                      fill={hit ? 'var(--signal-red)' : 'var(--ink-muted)'}
                      fontSize="11.5"
                      fontFamily="var(--font-mono), monospace"
                    >
                      {hit ? 'Dec hit' : `chunk ${i + 1}`}
                    </text>
                  </g>
                );
              })}
              <path
                d="M 424 53 L 478 53"
                stroke="var(--signal-red)"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <rect
                x="484"
                y="35"
                width="140"
                height="36"
                rx="6"
                fill="var(--signal-red-soft)"
                stroke="var(--signal-red)"
                strokeOpacity="0.45"
              />
              <text
                x="554"
                y="57"
                textAnchor="middle"
                fill="var(--signal-red)"
                fontSize="11"
                fontWeight="500"
              >
                Partial symptom only
              </text>

              {/* Divider */}
              <line x1="16" y1="94" x2="624" y2="94" stroke="var(--border-subtle)" strokeWidth="1" />

              {/* Track 2: SubQ Snap + Savant Dual Engine */}
              <text x="16" y="120" fill="var(--ink-primary)" fontSize="11.5" fontWeight="600">
                ChronoTrace: SubQ Snap 1.3 + SubQ Savant 1.4 (4M single context)
              </text>

              <rect
                x="16"
                y="136"
                width="144"
                height="72"
                rx="6"
                fill="var(--bg-panel)"
                stroke="var(--border-strong)"
                strokeWidth="1"
              />
              <text
                x="88"
                y="162"
                textAnchor="middle"
                fill="var(--ink-primary)"
                fontSize="11"
                fontWeight="600"
              >
                Full Repo + Diffs
              </text>
              <text
                x="88"
                y="179"
                textAnchor="middle"
                fill="var(--ink-secondary)"
                fontSize="11.5"
                fontFamily="var(--font-mono), monospace"
              >
                up to 3.5M tokens
              </text>
              <text
                x="88"
                y="194"
                textAnchor="middle"
                fill="var(--accent-primary)"
                fontSize="11.5"
                fontWeight="500"
                fontFamily="var(--font-mono), monospace"
              >
                0 chunking
              </text>

              {/* Connecting paths into Snap + Savant */}
              <path
                d="M 160 154 C 195 154, 200 146, 232 146"
                fill="none"
                stroke="var(--ink-muted)"
                strokeWidth="1.6"
              />
              <path
                d="M 160 188 C 195 188, 200 196, 232 196"
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="1.8"
              />

              <rect
                x="234"
                y="128"
                width="176"
                height="36"
                rx="6"
                fill="var(--bg-panel)"
                stroke="var(--border-strong)"
                strokeWidth="1"
              />
              <text
                x="322"
                y="150"
                textAnchor="middle"
                fill="var(--ink-primary)"
                fontSize="11"
                fontWeight="500"
                fontFamily="var(--font-mono), monospace"
              >
                Snap /v1/systemone
              </text>

              <rect
                x="234"
                y="176"
                width="176"
                height="40"
                rx="6"
                fill="var(--accent-primary-soft)"
                stroke="var(--accent-primary)"
                strokeOpacity="0.6"
                strokeWidth="1.2"
              />
              <text
                x="322"
                y="200"
                textAnchor="middle"
                fill="var(--accent-primary)"
                fontSize="11"
                fontWeight="600"
                fontFamily="var(--font-mono), monospace"
              >
                Savant /v1/responses
              </text>

              <path
                d="M 410 146 C 446 146, 446 172, 482 172"
                fill="none"
                stroke="var(--ink-muted)"
                strokeWidth="1.6"
              />
              <path
                d="M 410 196 C 446 196, 446 172, 482 172"
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="1.8"
              />

              <rect
                x="484"
                y="142"
                width="140"
                height="60"
                rx="6"
                fill="var(--signal-green-soft)"
                stroke="var(--signal-green)"
                strokeOpacity="0.6"
                strokeWidth="1.2"
              />
              <text
                x="554"
                y="167"
                textAnchor="middle"
                fill="var(--ink-primary)"
                fontSize="11"
                fontWeight="600"
              >
                Causal Chain + Fix
              </text>
              <text
                x="554"
                y="185"
                textAnchor="middle"
                fill="var(--signal-green)"
                fontSize="11.5"
                fontWeight="500"
                fontFamily="var(--font-mono), monospace"
              >
                + cached follow-up
              </text>
            </svg>
          </div>
        </motion.div>

        <motion.div
          id="architecture"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.3, delay: 0.06, ease: [0.23, 1, 0.32, 1] }}
          className="surface-panel flex min-w-0 scroll-mt-20 flex-col justify-between gap-4 p-5 sm:p-6 lg:col-span-5"
        >
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
              Built around Subquadratic APIs
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Each SubQ model handles the workload its attention architecture was designed for.
            </p>
            <div className="mt-3 overflow-hidden rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
              <motion.img
                src="/images/subquadratic-layers.jpg"
                alt="Parallel commit tracks converging linearly into SubQ Savant single-request attention"
                className="h-28 w-full object-cover object-center"
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>

          <dl className="space-y-4">
            <div className="border-t border-[var(--border-subtle)] pt-3">
              <dt className="flex items-center justify-between text-sm font-medium text-[var(--ink-primary)]">
                <span>SubQ Snap 1.3 pre-triage</span>
                <span className="text-xs font-medium text-[var(--ink-secondary)]">
                  <span className="font-mono">384K</span> window
                </span>
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Scores up to 35 commit diffs concurrently via{' '}
                <code className="font-mono text-[var(--ink-primary)]">/v1/systemone</code>,
                producing calibrated suspicion probabilities before global synthesis.
              </dd>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3">
              <dt className="flex items-center justify-between text-sm font-medium text-[var(--ink-primary)]">
                <span>SubQ Savant 1.4 global synthesis</span>
                <span className="text-xs font-medium text-[var(--accent-primary)]">
                  <span className="font-mono">4M</span> window
                </span>
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Reads the entire repo, commit history, Snap priors, and stack trace in one{' '}
                <code className="font-mono text-[var(--ink-primary)]">/v1/responses</code> call with
                strict JSON schema output.
              </dd>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3">
              <dt className="flex items-center justify-between text-sm font-medium text-[var(--ink-primary)]">
                <span>Stateful follow-up caching</span>
                <span className="text-xs font-medium text-[var(--signal-green)]">
                  <span className="font-mono">$0.01 / 1M</span> cached
                </span>
              </dt>
              <dd className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Follow-up questions chain via{' '}
                <code className="font-mono text-[var(--ink-primary)]">previous_response_id</code> so
                Savant answers against server-held repo state without re-uploading.
              </dd>
            </div>
          </dl>

          <div className="border-t border-[var(--border-subtle)] pt-3">
            <div className="mb-2 text-xs font-medium text-[var(--ink-muted)]">
              Verified across real stack traces & commit histories
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Image src="/icons/git.svg" alt="Git" width={20} height={20} unoptimized className="h-5 w-5" />
              <Image src="/icons/github.svg" alt="GitHub" width={20} height={20} unoptimized className="h-5 w-5" />
              <Image src="/icons/typescript.svg" alt="TypeScript" width={20} height={20} unoptimized className="h-5 w-5" />
              <Image src="/icons/postgres.svg" alt="PostgreSQL" width={20} height={20} unoptimized className="h-5 w-5" />
              <Image src="/icons/redis.svg" alt="Redis" width={22} height={19} unoptimized className="h-5 w-auto" />
              <Image src="/icons/cloudflare.svg" alt="Cloudflare" width={38} height={17} unoptimized className="h-4 w-auto" />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
