'use client';

import { ArrowDownRight, Play } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { HeroCausalSvg } from './HeroCausalSvg';

interface HeroStageProps {
  onQuickLaunch: () => void;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function HeroStage({ onQuickLaunch }: HeroStageProps) {
  return (
    <section
      id="top"
      className="mx-auto max-w-7xl scroll-mt-20 border-b border-[var(--border-subtle)] px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:pb-16 lg:pt-16"
      aria-label="ChronoTrace overview"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-5">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[3rem]"
            style={{ overflowWrap: 'break-word' }}
          >
            Find the three commits that broke production.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[var(--ink-secondary)]"
          >
            Pack your full repository, commit history, and stack trace into one 4M-token
            request. Catch multi-commit bugs RAG misses.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              onClick={onQuickLaunch}
              className="btn-tactile btn-primary inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-[8px] px-5 text-sm font-medium"
            >
              <Play size={15} weight="fill" aria-hidden="true" />
              Run live trace
            </button>

            <a
              href="#rag-proof"
              className="btn-tactile hover-border inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-4 text-sm font-medium text-[var(--ink-primary)]"
            >
              See RAG comparison
              <ArrowDownRight
                size={15}
                weight="regular"
                className="text-[var(--ink-muted)]"
                aria-hidden="true"
              />
            </a>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.14, ease: EASE_OUT }}
          className="min-w-0 lg:col-span-7"
        >
          <HeroCausalSvg />
        </motion.div>
      </div>
    </section>
  );
}
