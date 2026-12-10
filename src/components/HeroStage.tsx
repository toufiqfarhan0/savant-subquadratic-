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
      className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 sm:pt-12 lg:pb-14 lg:pt-14"
      aria-label="ChronoTrace overview"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left copy column — max 2-line display, <=20-word subtext, 1 primary + 1 secondary CTA */}
        <div className="min-w-0 lg:col-span-5">
          <motion.h1
            initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.32, delay: 0, ease: EASE_OUT }}
            className="text-4xl font-bold leading-[1.05] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl"
            style={{ overflowWrap: 'break-word' }}
          >
            Find the three commits that broke production.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.32, delay: 0.1, ease: EASE_OUT }}
            className="mt-4 max-w-[50ch] text-base leading-relaxed text-[var(--ink-secondary)]"
          >
            Pack your codebase, git history, and stack trace into one 4M-token SubQ Savant
            request to catch bugs RAG misses.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.32, delay: 0.2, ease: EASE_OUT }}
            className="mt-7 flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              onClick={onQuickLaunch}
              className="btn-tactile btn-primary inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-[10px] px-5 text-sm font-semibold"
            >
              <Play size={16} weight="fill" aria-hidden="true" />
              Run live trace
            </button>

            <a
              href="#rag-proof"
              className="btn-tactile hover-border inline-flex min-h-[48px] items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-4 text-sm font-medium text-[var(--ink-primary)]"
            >
              See RAG proof
              <ArrowDownRight size={16} weight="regular" className="text-[var(--ink-muted)]" aria-hidden="true" />
            </a>
          </motion.div>
        </div>

        {/* Right interactive animated SVG stage */}
        <motion.div
          initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.36, delay: 0.18, ease: EASE_OUT }}
          className="min-w-0 lg:col-span-7"
        >
          <HeroCausalSvg />
        </motion.div>
      </div>
    </section>
  );
}
