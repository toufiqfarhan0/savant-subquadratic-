import type { CommitEntry } from '@/types/chronotrace';

export function buildNoiseCommits(prefix: string, count: number): CommitEntry[] {
  const templates: Array<{ author: string; msg: string; file: string; diff: string }> = [
    {
      author: 'k.watanabe',
      msg: 'chore(deps): bump vitest and eslint ruleset',
      file: 'package.json',
      diff: '--- a/package.json\n+++ b/package.json\n-    "vitest": "^2.1.4"\n+    "vitest": "^3.0.2"',
    },
    {
      author: 'e.morales',
      msg: 'style(ui): refine table border contrast in ops view',
      file: 'src/styles/tokens.css',
      diff: '--- a/src/styles/tokens.css\n+++ b/src/styles/tokens.css\n-  --border-subtle: #1d283a;\n+  --border-subtle: #243857;',
    },
    {
      author: 'l.nguyen',
      msg: 'docs: add runbook notes for alert triage rotation',
      file: 'docs/runbook.md',
      diff: '--- a/docs/runbook.md\n+++ b/docs/runbook.md\n+Verify metric latency buckets before escalating on-call.',
    },
    {
      author: 'a.okafor',
      msg: 'test(metrics): add snapshot test for histogram buckets',
      file: 'tests/metrics.test.ts',
      diff: '--- a/tests/metrics.test.ts\n+++ b/tests/metrics.test.ts\n+expect(buckets).toEqual([10, 50, 200, 1000]);',
    },
    {
      author: 'd.bergman',
      msg: 'feat(telemetry): emit structured span durations on boot',
      file: 'src/telemetry/spans.ts',
      diff: '--- a/src/telemetry/spans.ts\n+++ b/src/telemetry/spans.ts\n+export function recordBootSpan(ms: number) { return { span: "boot", ms }; }',
    },
    {
      author: 't.silva',
      msg: 'refactor(logger): format ISO timestamps in UTC',
      file: 'src/lib/logger.ts',
      diff: '--- a/src/lib/logger.ts\n+++ b/src/lib/logger.ts\n-const ts = Date.now();\n+const ts = new Date().toISOString();',
    },
  ];

  const out: CommitEntry[] = [];
  const startMs = Date.parse('2026-08-01T09:00:00Z');
  for (let i = 0; i < count; i += 1) {
    const tpl = templates[i % templates.length]!;
    const shaNum = (1000 + i * 37).toString(16);
    const dateIso = new Date(startMs + i * 36 * 3600 * 1000).toISOString();
    out.push({
      sha: `${prefix}${shaNum}`,
      author: tpl.author,
      dateIso,
      message: `${tpl.msg} (#${210 + i})`,
      filesChanged: [tpl.file],
      diff: tpl.diff,
      isCulprit: false,
    });
  }
  return out;
}
