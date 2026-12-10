'use client';

import { memo, useRef } from 'react';
import Link from 'next/link';
import { DownloadSimple } from '@phosphor-icons/react';
import * as m from 'motion/react-m';

interface NavbarProps {
  activeRoute: 'home' | 'workbench' | 'pipeline';
  showWorkbenchControls?: boolean;
  demoOnly?: boolean;
  onToggleDemoOnly?: (next: boolean) => void;
  hasTraceResult?: boolean;
  onExportMarkdown?: () => void;
}

const NAV_LINKS = [
  { key: 'home' as const, label: 'Overview', href: '/' },
  { key: 'workbench' as const, label: 'Workbench', href: '/workbench' },
  { key: 'pipeline' as const, label: 'Pipeline', href: '/pipeline' },
];

export const Navbar = memo(function Navbar({
  activeRoute,
  showWorkbenchControls = false,
  demoOnly = true,
  onToggleDemoOnly,
  hasTraceResult = false,
  onExportMarkdown,
}: NavbarProps) {
  const modeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const options = [
    { key: 'live', label: 'Live API', shortLabel: 'Live', value: false },
    { key: 'replay', label: 'Cached', shortLabel: 'Cached', value: true },
  ] as const;

  function handleModeKeyDown(idx: number, e: React.KeyboardEvent<HTMLButtonElement>) {
    if (!onToggleDemoOnly) return;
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
    <header className="relative z-20">
      <div className="mx-auto flex min-h-[76px] max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 md:flex-nowrap md:px-10 md:py-0">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center text-[19px] font-semibold tracking-[-0.03em] text-[var(--color-ink)] no-underline"
        >
          ChronoTrace
        </Link>

        <div className="flex flex-wrap items-center gap-3 md:flex-nowrap md:gap-7">
          <nav aria-label="Primary navigation" className="flex items-center gap-3.5 md:gap-6">
            {NAV_LINKS.map((item) => {
              const isCurrent = activeRoute === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] items-center whitespace-nowrap text-[14px] font-medium underline underline-offset-4 transition-colors ${
                    isCurrent
                      ? 'text-[var(--color-ink)] decoration-[var(--color-accent-2)]'
                      : 'text-[var(--color-ink-2)] decoration-transparent hover:text-[var(--color-ink)] hover:decoration-[var(--color-accent-2)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {showWorkbenchControls && onToggleDemoOnly && onExportMarkdown ? (
            <>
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
                className="stock-action stock-action-compact whitespace-nowrap text-[14px]"
              >
                <DownloadSimple size={15} weight="regular" className="sm:hidden" aria-hidden="true" />
                <span className="hidden sm:inline">Export report</span>
              </button>
            </>
          ) : (
            <Link
              href="/workbench"
              className="stock-action stock-action-compact hidden whitespace-nowrap text-[14px] no-underline sm:inline-flex"
            >
              Launch app
            </Link>
          )}
        </div>
      </div>
    </header>
  );
});
