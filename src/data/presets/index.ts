import { PRESET_POOL_LEAK } from './preset-pool-leak';
import { PRESET_RACE_BILLING } from './preset-race-billing';
import { PRESET_TENANT_CACHE } from './preset-tenant-cache';
import type { IncidentInput } from '@/types/chronotrace';

export const INCIDENT_PRESETS: IncidentInput[] = [
  PRESET_POOL_LEAK,
  PRESET_TENANT_CACHE,
  PRESET_RACE_BILLING,
];

export function getPresetById(id: string): IncidentInput | undefined {
  return INCIDENT_PRESETS.find((preset) => preset.id === id);
}
