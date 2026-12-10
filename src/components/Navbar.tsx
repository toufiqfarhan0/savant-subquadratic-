'use client';

import { memo, useRef } from 'react';
import { DownloadSimple } from '@phosphor-icons/react';
import * as m from 'motion/react-m';

interface NavbarProps {
  subqOnline: boolean;
  demoOnly: boolean;
  onToggleDemoOnly: (next: boolean) => void;
  hasTraceResult: boolean;
  onExportMarkdown: () => void;
}

export const Navbar = memo(function Navbar({
  subqOnline,
  demoOnly,
  onToggleDemoOnly,
  hasTraceResult,
  onExportMarkdown,
}: NavbarProps) {
  const modeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const options = [
    { key: 'live', label: 'Live API', shortLabel: 'Live', value: false },
    { key: 'replay', label: 'Cached mode', shortLabel: 'Cached', value: true },
  ] as const;

  function handleModeKeyDown(idx: number, e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (idx + 1) % options.length;
      onToggleDemoOnly(options[next]!.value);
      modeRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (idx - 1 + options.length) % options.length;
      onToggleDemoOnly(options[prev]!.value);
      modeRefs.current[prev]?.focus();
    }
  }

  return (
    <header
      className="sticky top-0 border-b border-[var(--color-rule)] backdrop-blur-sm"
      style={{
        zIndex: 'var(--z-sticky-nav)',
        backgroundColor: 'color-mix(in oklab, var(--color-paper) 92%, transparent)',
      }}
    >
      <div className="mx-auto flex min-h-[64px] max-w-[1440px] items-center justify-between gap-4 px-4 md:px-10">
        <div className="flex min-w-0 items-center gap-6">
          <a
            href="#top"
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 text-[var(--color-ink)] no-underline"
          >
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" className="shrink-0" aria-hidden="true">
              <rect
                x="2"
                y="2"
                width="28"
                height="28"
                rx="6"
                fill="var(--color-cotton)"
                stroke="var(--color-rule-2)"
                strokeWidth="1.5"
              />
              <path
                d="M7 21 C12 10, 19 20, 25 10"
                stroke="var(--color-ink)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="7" cy="21" r="2.2" fill="var(--color-ink)" />
              <circle cx="16" cy="15.5" r="2.2" fill="var(--color-muted)" />
              <circle cx="25" cy="10" r="2.6" fill="var(--color-paid)" />
            </svg>
            <span className="whitespace-nowrap text-[17px] font-semibold tracking-[-0.03em] text-[var(--color-ink)]">
              ChronoTrace
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
            <a
              href="#workbench"
              className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-[var(--color-ink-2)] underline decoration-transparent underline-offset-4 transition-colors hover:text-[var(--color-ink)] hover:decoration-[var(--color-accent-2)]"
            >
              Workbench
            </a>
            <a
              href="#rag-comparison-heading"
              className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-[var(--color-ink-2)] underline decoration-transparent underline-offset-4 transition-colors hover:text-[var(--color-ink)] hover:decoration-[var(--color-accent-2)]"
            >
              Savant vs. RAG
            </a>
            <a
              href="#architecture"
              className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-[var(--color-ink-2)] underline decoration-transparent underline-offset-4 transition-colors hover:text-[var(--color-ink)] hover:decoration-[var(--color-accent-2)]"
            >
              Pipeline
            </a>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <span
            className="hidden items-center gap-1.5 text-[13px] font-medium text-[var(--color-muted)] xl:inline-flex"
            title={subqOnline ? 'SUBQ_API_KEY configured on server' : 'Using cached incident replays'}
          >
            {subqOnline ? 'Savant 4M ready' : 'Replay ready'}
          </span>

          <div
            className="groove relative flex items-center p-[3px]"
            role="radiogroup"
            aria-label="Execution mode"
          >
            {options.map((opt, idx) => {
              const active = demoOnly === opt.value;
              return (
                <button
                  key={opt.key}
                  ref={(el) => {
                    modeRefs.current[idx] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onToggleDemoOnly(opt.value)}
                  onKeyDown={(e) => handleModeKeyDown(idx, e)}
                  className={`relative z-10 min-h-[44px] cursor-pointer whitespace-nowrap px-3 text-[13px] font-medium transition-colors sm:px-3.5 ${
                    active ? 'text-[var(--color-ink)]' : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {active && (
                    <m.span
                      layoutId="coral-mode-pill"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="stock absolute inset-0 -z-10 rounded-[7px]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="sm:hidden">{opt.shortLabel}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onExportMarkdown}
            disabled={!hasTraceResult}
            aria-label="Export postmortem as Markdown"
            className="stock-action stock-action-compact text-[13px]"
          >
            <DownloadSimple size={16} weight="regular" aria-hidden="true" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </div>
    </header>
  );
});
