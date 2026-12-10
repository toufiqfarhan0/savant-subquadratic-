'use client';

import { ArrowUpRight } from '@phosphor-icons/react';

interface ArchitectureBandProps {
  onOpenWorkbench: () => void;
}

const STAGES = [
  {
    step: '01',
    title: 'Commit triage in SubQ Snap',
    detail:
      'SubQ Snap 1.3 scans up to 35 recent commit diffs alongside the failing trace, ranking suspicious mutations before heavy synthesis starts.',
    endpoint: '/v1/systemone',
  },
  {
    step: '02',
    title: 'Single-shot 4M context in Savant',
    detail:
      'Instead of splitting your codebase into 512-token RAG chunks, SubQ Savant 1.4 reads source files and history together inside a 4M-token budget.',
    endpoint: '/v1/responses',
  },
  {
    step: '03',
    title: 'Stateful follow-ups on cached context',
    detail:
      'Follow-up questions chain through previous_response_id so you can audit sibling call sites and rollout plans without re-sending the repository.',
    endpoint: 'previous_response_id',
  },
];

export function ArchitectureBand({ onOpenWorkbench }: ArchitectureBandProps) {
  return (
    <section
      id="architecture"
      aria-labelledby="architecture-heading"
      className="board border-t border-[var(--color-rule)] py-16 md:py-24"
    >
      <div className="mx-auto max-w-[1440px] px-4 md:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[54ch]">
            <h2
              id="architecture-heading"
              className="text-[clamp(1.75rem,3vw,2.35rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--color-board-type)]"
            >
              Why one 4M request catches what retrieval misses.
            </h2>
            <p className="mt-3 text-[16px] leading-[1.55] text-[var(--color-board-type)] opacity-80">
              Multi-commit failures rarely share variable names with the stack trace. Keeping the
              full history in context preserves every invariant change.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenWorkbench}
            className="stock-action shrink-0 self-start whitespace-nowrap text-[14px] md:self-auto"
          >
            <span>Inspect live presets</span>
            <ArrowUpRight size={16} weight="regular" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STAGES.map((stage) => (
            <article key={stage.step} className="board-card flex min-w-0 flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="fig text-[14px] font-semibold text-[var(--color-paid)]">
                    {stage.step}
                  </span>
                  <code className="font-mono text-[12px] text-[var(--color-muted)]">
                    {stage.endpoint}
                  </code>
                </div>
                <h3 className="mt-3 text-[18px] font-semibold leading-snug text-[var(--color-ink)]">
                  {stage.title}
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.6] text-[var(--color-ink-2)]">
                  {stage.detail}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
