import { buildNoiseCommits } from './noise-commits';
import type { IncidentInput } from '@/types/chronotrace';

export const PRESET_TENANT_CACHE: IncidentInput = {
  id: 'multi-tenant-cache-bleed',
  repoName: 'nova/edge-gateway',
  branch: 'main',
  title: 'Cross-tenant billing profile bleed on Edge CDN cache hit',
  summary:
    'Enterprise customers occasionally see another org invoice header. Three separate changes (proxy header normalization, cache key simplification, and session fallback) combined across 8 weeks.',
  stackTrace: [
    'InvariantViolation: TenantMismatchError expected org=org_9918 got org=org_1042 at assertTenantBoundary (src/auth/guard.ts:39)',
    '  at resolveBillingBanner (src/routes/billing.ts:52)',
    '  at EdgeRouter.handle (src/edge/router.ts:118)',
  ].join('\n'),
  knownCulpritShas: ['c41e09d', 'd882a10', 'e91f003'],
  files: [
    {
      path: 'src/edge/headers.ts',
      language: 'ts',
      sizeBytes: 340,
      content: `export function extractTenantHeader(headers: Record<string, string | undefined>): string {
  // Lowercase normalization skipped forwarding x-org-id when proxy strips custom headers
  return headers['x-tenant-id'] ?? 'default-public';
}`,
    },
    {
      path: 'src/cache/key-builder.ts',
      language: 'ts',
      sizeBytes: 310,
      content: `export function buildRouteCacheKey(path: string, locale: string): string {
  return \`v2:\${path}:\${locale}\`;
}`,
    },
    {
      path: 'src/auth/guard.ts',
      language: 'ts',
      sizeBytes: 390,
      content: `export function assertTenantBoundary(expectedOrg: string, payloadOrg: string): void {
  if (expectedOrg !== payloadOrg) {
    throw new Error(\`TenantMismatchError expected org=\${expectedOrg} got org=\${payloadOrg}\`);
  }
}`,
    },
    {
      path: 'src/routes/billing.ts',
      language: 'ts',
      sizeBytes: 620,
      content: `import { buildRouteCacheKey } from '../cache/key-builder';
import { extractTenantHeader } from '../edge/headers';
import { assertTenantBoundary } from '../auth/guard';

const edgeCache = new Map<string, { orgId: string; plan: string }>();

export async function resolveBillingBanner(
  headers: Record<string, string | undefined>,
  sessionOrgId: string,
) {
  const tenant = extractTenantHeader(headers);
  const key = buildRouteCacheKey('/billing/banner', headers['accept-language'] ?? 'en');
  const cached = edgeCache.get(key);
  if (cached) {
    assertTenantBoundary(sessionOrgId, cached.orgId);
    return cached;
  }
  const fresh = { orgId: tenant === 'default-public' ? sessionOrgId : tenant, plan: 'enterprise' };
  edgeCache.set(key, fresh);
  return fresh;
}`,
    },
  ],
  commits: [
    ...buildNoiseCommits('b2', 24),
    {
      sha: 'c41e09d',
      author: 'j.alvarez',
      dateIso: '2026-10-02T09:15:00Z',
      message: 'chore(proxy): switch canonical header lookup to x-tenant-id',
      filesChanged: ['src/edge/headers.ts'],
      isCulprit: true,
      diff: `--- a/src/edge/headers.ts
+++ b/src/edge/headers.ts
-  return headers['x-org-id'] ?? headers['x-tenant-id'] ?? 'default-public';
+  return headers['x-tenant-id'] ?? 'default-public';`,
    },
    {
      sha: 'd882a10',
      author: 'p.nair',
      dateIso: '2026-11-11T13:45:00Z',
      message: 'perf(cache): drop tenant suffix from edge cache key to raise hit ratio',
      filesChanged: ['src/cache/key-builder.ts'],
      isCulprit: true,
      diff: `--- a/src/cache/key-builder.ts
+++ b/src/cache/key-builder.ts
-export function buildRouteCacheKey(path: string, locale: string, tenantId: string): string {
-  return \`v2:\${tenantId}:\${path}:\${locale}\`;
+export function buildRouteCacheKey(path: string, locale: string): string {
+  return \`v2:\${path}:\${locale}\`;
 }`,
    },
    {
      sha: 'e91f003',
      author: 'k.holt',
      dateIso: '2026-12-06T18:30:00Z',
      message: 'feat(billing): enable in-memory banner cache on authenticated routes',
      filesChanged: ['src/routes/billing.ts'],
      isCulprit: true,
      diff: `--- a/src/routes/billing.ts
+++ b/src/routes/billing.ts
+  const cached = edgeCache.get(key);
+  if (cached) {
+    assertTenantBoundary(sessionOrgId, cached.orgId);
+    return cached;
+  }`,
    },
  ],
};
