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
    { key: 'replay', label: 'Cached mode', shortLabel: 'Replay', value: true },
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
      className="sticky top-0 z-40 border-b-2 border-[var(--color-rule)]"
      style={{ backgroundColor: 'var(--color-shade)' }}
    >
      <div className="mx-auto flex min-h-[58px] max-w-[1440px] items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <a
            href="#main-content"
            className="flex min-h-[44px] min-w-0 items-center gap-2 text-[var(--color-ink)]"
          >
            <svg width="20" height="20" viewBox="0 0 32 32" fill="none" className="shrink-0" aria-hidden="true">
              <rect
                x="1"
                y="1"
                width="30"
                height="30"
                rx="4"
                fill="var(--color-paper-2)"
                stroke="var(--color-accent-2)"
                strokeWidth="2"
              />
              <path
                d="M6 21 C11 10, 20 21, 26 10"
                stroke="var(--color-accent)"
                strokeWidth="2.5"
                strokeLinecap="square"
              />
              <rect x="5" y="19" width="4" height="4" fill="var(--color-ink-2)" />
              <rect x="14" y="14" width="5" height="5" fill="var(--color-accent)" />
              <rect x="24" y="8" width="4" height="4" fill="var(--color-accent-2)" />
            </svg>
            <span className="arcade-wordmark whitespace-nowrap text-[13px] tracking-normal text-[var(--color-ink)] sm:text-lg">
              CHRONOTRACE
            </span>
          </a>

          <span
            className="hidden h-5 w-[2px] bg-[var(--color-rule)] sm:inline-block"
            aria-hidden="true"
          />

          <span className="hidden whitespace-nowrap text-xs font-bold text-[var(--color-accent-2)] sm:inline">
            SubQ Savant 4M
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className="hidden items-center gap-2 px-2 text-xs font-bold md:inline-flex"
            style={{
              color: subqOnline ? 'var(--color-accent-2)' : 'var(--color-accent)',
            }}
            title={subqOnline ? 'SUBQ_API_KEY active on server' : 'Using cached incident replays'}
          >
            <span
              className="h-2.5 w-2.5"
              style={{
                backgroundColor: subqOnline ? 'var(--color-accent-2)' : 'var(--color-accent)',
              }}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">{subqOnline ? 'P1 Live' : 'Replay'}</span>
          </span>

          <div
            className="relative flex items-center rounded-[4px] border-2 border-[var(--color-rule)] bg-[var(--color-paper)] p-[2px]"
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
                  tabIndex={active ? 0 : -1}
                  onClick={() => onToggleDemoOnly(opt.value)}
                  onKeyDown={(e) => handleModeKeyDown(idx, e)}
                  className="relative z-10 min-h-[44px] whitespace-nowrap rounded-[2px] px-2.5 text-xs font-bold sm:px-3 md:min-h-[34px]"
                  style={{
                    color: active ? 'var(--color-accent-ink)' : 'var(--color-ink-2)',
                  }}
                >
                  {active && (
                    <m.span
                      layoutId="arcade-nav-mode"
                      transition={{ duration: 0.08 }}
                      className="absolute inset-0 -z-10 rounded-[2px]"
                      style={{
                        backgroundColor:
                          opt.value === false ? 'var(--color-accent-2)' : 'var(--color-accent)',
                      }}
                    />
                  )}
                  <span className="sm:hidden">{opt.shortLabel}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {hasTraceResult && (
            <button
              type="button"
              onClick={onExportMarkdown}
              aria-label="Export report as Markdown"
              className="arcade-btn-secondary inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 whitespace-nowrap px-3 text-xs md:min-h-[38px] md:min-w-0"
            >
              <DownloadSimple size={15} weight="bold" aria-hidden="true" />
              <span className="hidden sm:inline">Export</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
});
