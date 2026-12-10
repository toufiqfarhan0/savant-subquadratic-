import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { buildLiveBenchmarkSpecs } from '@/lib/preset-view-data';

export const dynamic = 'force-dynamic';

const STAGES = [
  {
    step: '01',
    title: 'Commit pre-triage in SubQ Snap',
    detail:
      'SubQ Snap 1.3 scans recent commit diffs alongside the failing crash trace, scoring suspicious mutations before full synthesis begins.',
    endpoint: '/v1/systemone',
  },
  {
    step: '02',
    title: 'Single-shot ingest in Savant',
    detail:
      'Instead of sharding source files into isolated RAG fragments, SubQ Savant 1.4 packs full source files and commit history into a unified 4M-token context.',
    endpoint: '/v1/responses',
  },
  {
    step: '03',
    title: 'Stateful follow-ups on cached history',
    detail:
      'Follow-up queries chain via previous_response_id so engineers inspect sibling call sites and rollout steps without re-uploading the repository.',
    endpoint: 'previous_response_id',
  },
];

export default function PipelinePage() {
  const specs = buildLiveBenchmarkSpecs();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <section className="desk border-b border-[var(--color-rule)] pb-14">
        <Navbar activeRoute="pipeline" />

        <div className="mx-auto max-w-[1440px] px-4 pt-8 md:px-10 md:pt-12">
          <h1 className="max-w-[18ch] text-[clamp(2.2rem,4vw,3.3rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-[var(--color-ink)]">
            How single-shot context replaces chunked RAG.
          </h1>
          <p className="mt-4 max-w-[54ch] text-[16px] leading-[1.55] text-[var(--color-ink-2)]">
            Multi-commit failures span unrelated files weeks apart. ChronoTrace combines live diff
            pre-scoring with SubQ Savant’s 4M-token context window.
          </p>
          <div className="mt-7">
            <Link href="/workbench" className="btn btn-ink whitespace-nowrap text-[14px] no-underline">
              Open interactive workbench
            </Link>
          </div>
        </div>
      </section>

      <main id="main-content" tabIndex={-1} className="flex-1">
        <section
          aria-labelledby="stages-heading"
          className="border-b border-[var(--color-rule)] py-14 md:py-20"
        >
          <div className="mx-auto max-w-[1440px] px-4 md:px-10">
            <h2
              id="stages-heading"
              className="text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold tracking-[-0.03em] text-[var(--color-ink)]"
            >
              Three-stage forensic flow
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {STAGES.map((stage) => (
                <article key={stage.step} className="stock flex min-w-0 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="fig text-[14px] font-semibold text-[var(--color-paid)]">
                        {stage.step}
                      </span>
                      <code className="font-mono text-[12px] text-[var(--color-muted)]">
                        {stage.endpoint}
                      </code>
                    </div>
                    <h3 className="mt-3 text-[18px] font-semibold leading-snug text-[var(--color-print)]">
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

        <section aria-labelledby="benchmark-heading" className="board py-16 md:py-20">
          <div className="mx-auto max-w-[1440px] px-4 md:px-10">
            <h2
              id="benchmark-heading"
              className="text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold tracking-[-0.03em] text-[var(--color-board-type)]"
            >
              Live runs vs. Chunked BM25 baseline
            </h2>
            <p className="mt-2 max-w-[56ch] text-[15px] text-[var(--color-board-type)] opacity-80">
              Empirical Top-5 BM25 retrieval scores computed on every repository bundle alongside live
              measured SubQ Savant runs.
            </p>

            <div className="board-card mt-8 overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[var(--color-rule)] text-[13px] text-[var(--color-muted)]">
                    <th className="px-6 py-4 font-medium">Repository</th>
                    <th className="px-6 py-4 font-medium">Packed tokens</th>
                    <th className="px-6 py-4 font-medium">Top-5 BM25 recall</th>
                    <th className="px-6 py-4 font-medium">Live Savant result</th>
                    <th className="px-6 py-4 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-rule)]">
                  {specs.map((spec) => (
                    <tr key={spec.id}>
                      <td className="px-6 py-4 font-mono text-[13px] font-medium text-[var(--color-print)]">
                        {spec.repoName}
                      </td>
                      <td className="fig px-6 py-4 text-[var(--color-ink-2)]">
                        {spec.estimatedTokens.toLocaleString()}
                      </td>
                      <td className="fig px-6 py-4 text-[var(--color-muted)]">
                        {Math.round(spec.ragBaseline.recall * 100)}%
                      </td>
                      <td className="fig px-6 py-4 font-semibold text-[var(--color-paid)]">
                        {spec.liveResult
                          ? `${spec.liveResult.analysis.causalChain.length} linked (${(spec.liveResult.usage.latencyMs / 1000).toFixed(1)}s)`
                          : 'Not run yet'}
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          href={`/workbench?preset=${encodeURIComponent(spec.id)}`}
                          className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-[var(--color-print)] underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
                        >
                          {spec.liveResult ? 'View in workbench' : 'Run live trace'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] py-8 text-[13px] text-[var(--color-muted)]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between md:px-10">
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
            ChronoTrace
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Overview
            </Link>
            <Link
              href="/how-it-works"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              How it works
            </Link>
            <Link
              href="/workbench"
              className="inline-flex min-h-[44px] items-center underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Workbench
            </Link>
            <Link
              href="/pitch"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1 underline decoration-[var(--color-rule-2)] hover:decoration-[var(--color-accent-2)]"
            >
              Pitch
            </Link>
            <span>SubQ Savant 1.4 and SubQ Snap 1.3</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
