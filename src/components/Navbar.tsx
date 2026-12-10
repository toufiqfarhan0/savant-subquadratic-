'use client';

import { memo } from 'react';
import Link from 'next/link';
import { DownloadSimple } from '@phosphor-icons/react';

interface NavbarProps {
  activeRoute: 'home' | 'how-it-works' | 'workbench' | 'pipeline' | 'pitch';
  showWorkbenchControls?: boolean;
  subqOnline?: boolean;
  hasTraceResult?: boolean;
  onExportMarkdown?: () => void;
}

const NAV_LINKS = [
  { key: 'home' as const, label: 'Overview', href: '/' },
  { key: 'how-it-works' as const, label: 'How it works', href: '/how-it-works' },
  { key: 'workbench' as const, label: 'Workbench', href: '/workbench' },
  { key: 'pipeline' as const, label: 'Pipeline', href: '/pipeline' },
  { key: 'pitch' as const, label: 'Pitch', href: '/pitch' },
];

export const Navbar = memo(function Navbar({
  activeRoute,
  showWorkbenchControls = false,
  subqOnline = false,
  hasTraceResult = false,
  onExportMarkdown,
}: NavbarProps) {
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
          <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-x-2 gap-y-1 md:gap-5">
            {NAV_LINKS.map((item) => {
              const isCurrent = activeRoute === item.key;
              const hideOnWideMarketing = !showWorkbenchControls && item.key === 'workbench';
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center whitespace-nowrap px-1 text-[14px] font-medium underline underline-offset-4 transition-colors ${
                    hideOnWideMarketing ? 'sm:hidden ' : ''
                  }${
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

          {showWorkbenchControls && onExportMarkdown ? (
            <>
              <span
                role="status"
                className="stock-flat inline-flex min-h-[44px] items-center gap-2 px-3 text-[13px] font-medium text-[var(--color-ink-2)]"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: subqOnline ? 'var(--color-success)' : 'var(--color-error)',
                  }}
                />
                <span>{subqOnline ? 'Live SubQ API' : 'API key required'}</span>
              </span>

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
              Open workbench
            </Link>
          )}
        </div>
      </div>
    </header>
  );
});
