/**
 * Clinical Oversight Aggregation Engine
 * Computes 30-day dimension-wise validation metrics for the Audit Dashboard.
 */

import { supabase } from '@/integrations/supabase/client';

export interface DimensionMetric {
  dimension: string;
  validated: number;
  reduced_confidence: number;
  not_validated: number;
  total: number;
}

export interface VersionRecord {
  agent_version: string;
  count: number;
}

/**
 * Fetch per-dimension validation rates for the last 30 days.
 * Aggregates from the JSONB checklist array stored per validation record.
 */
export async function fetchDimensionMetrics(organizationId?: string | null): Promise<DimensionMetric[]> {
  try {
    const since = new Date();
    since.setDate(since.getDate() - 30);

    let query = supabase
      .from('clinical_oversight_validations')
      .select('checklist')
      .gte('created_at', since.toISOString());

    if (organizationId) {
      query = query.eq('organization_id', organizationId);
    }

    const { data, error } = await query;

    if (error || !data) {
      console.error('[AggregationEngine] Failed to fetch metrics:', error?.message);
      return [];
    }

    // Aggregate dimension statuses from JSONB checklists
    const dimensionMap: Record<string, DimensionMetric> = {};

    for (const row of data) {
      const checklist = row.checklist as unknown as Array<{
        dimension: string;
        status: string;
      }>;
      if (!Array.isArray(checklist)) continue;

      for (const item of checklist) {
        if (!dimensionMap[item.dimension]) {
          dimensionMap[item.dimension] = {
            dimension: item.dimension,
            validated: 0,
            reduced_confidence: 0,
            not_validated: 0,
            total: 0,
          };
        }
        dimensionMap[item.dimension].total++;
        if (item.status === 'validated') dimensionMap[item.dimension].validated++;
        else if (item.status === 'reduced_confidence') dimensionMap[item.dimension].reduced_confidence++;
        else if (item.status === 'not_validated') dimensionMap[item.dimension].not_validated++;
      }
    }

    return Object.values(dimensionMap);
  } catch (err) {
    console.error('[AggregationEngine] Unexpected error:', err);
    return [];
  }
}

// ─── Precision Metrics ────────────────────────────────────────────────────────

export interface PrecisionMetrics {
  personalizedBaselinePercent: number;
  medicationModifierPercent: number;
  avgScansUsed: number;
  phaseDistribution: Record<string, number>;
  totalValidations: number;
}

/**
 * Fetch precision medicine metrics from stored checklists.
 * Aggregated, non-identifiable.
 */
export async function fetchPrecisionMetrics(organizationId?: string | null): Promise<PrecisionMetrics> {
  const defaultMetrics: PrecisionMetrics = {
    personalizedBaselinePercent: 0,
    medicationModifierPercent: 0,
    avgScansUsed: 0,
    phaseDistribution: { Stable: 0, Adapting: 0, Recovering: 0, Drifting: 0 },
    totalValidations: 0,
  };

  try {
    const since = new Date();
    since.setDate(since.getDate() - 30);

    let query = supabase
      .from('clinical_oversight_validations')
      .select('checklist')
      .gte('created_at', since.toISOString());

    if (organizationId) {
      query = query.eq('organization_id', organizationId);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) return defaultMetrics;

    let p1Validated = 0;
    let p2Validated = 0;
    let totalScans = 0;
    let scansCount = 0;
    const phases: Record<string, number> = { Stable: 0, Adapting: 0, Recovering: 0, Drifting: 0 };

    for (const row of data) {
      const checklist = (row as any).checklist as Array<{
        dimension: string;
        status: string;
        isPrecisionDimension?: boolean;
      }> | null;

      if (Array.isArray(checklist)) {
        const p1 = checklist.find(i => i.dimension === 'Personal Baseline Applied');
        const p2 = checklist.find(i => i.dimension === 'Medication Context Personalized');

        if (p1?.status === 'validated') p1Validated++;
        if (p2?.status === 'validated') p2Validated++;
      }
    }

    return {
      personalizedBaselinePercent: data.length > 0 ? Math.round((p1Validated / data.length) * 100) : 0,
      medicationModifierPercent: data.length > 0 ? Math.round((p2Validated / data.length) * 100) : 0,
      avgScansUsed: scansCount > 0 ? Math.round(totalScans / scansCount) : 0,
      phaseDistribution: phases,
      totalValidations: data.length,
    };
  } catch (err) {
    console.error('[AggregationEngine] Precision metrics error:', err);
    return defaultMetrics;
  }
}

/**
 * Fetch unique agent version counts from all stored validations.
 */
export async function fetchVersionHistory(organizationId?: string | null): Promise<VersionRecord[]> {
  try {
    let query = supabase
      .from('clinical_oversight_validations')
      .select('agent_version');

    if (organizationId) {
      query = query.eq('organization_id', organizationId);
    }

    const { data, error } = await query;

    if (error || !data) return [];

    const versionMap: Record<string, number> = {};
    for (const row of data) {
      versionMap[row.agent_version] = (versionMap[row.agent_version] ?? 0) + 1;
    }

    return Object.entries(versionMap).map(([agent_version, count]) => ({
      agent_version,
      count,
    }));
  } catch (err) {
    console.error('[AggregationEngine] Version fetch error:', err);
    return [];
  }
}
