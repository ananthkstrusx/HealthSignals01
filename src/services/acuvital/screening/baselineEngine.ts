/**
 * IADL: Personal Baseline Engine
 * 
 * Manages user_baselines table: rolling median of last N valid scans.
 * Reads N and min_confidence from config.
 */

import { supabase } from '@/integrations/supabase/client';
import type { PSLConfig, UserBaseline } from './types';

/**
 * Compute median of a sorted array.
 */
function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function std(arr: number[], meanVal: number): number {
  if (arr.length < 2) return 0;
  const variance = arr.reduce((s, v) => s + (v - meanVal) ** 2, 0) / (arr.length - 1);
  return Math.sqrt(variance);
}

/**
 * Get current baselines for a user across all metrics.
 */
export async function getUserBaselines(userId: string): Promise<Record<string, UserBaseline>> {
  const { data, error } = await supabase
    .from('user_baselines')
    .select('*')
    .eq('user_id', userId);

  if (error || !data) return {};

  const result: Record<string, UserBaseline> = {};
  for (const row of data) {
    result[row.metric] = {
      metric: row.metric,
      baselineValue: row.baseline_value,
      meanValue: row.mean_value,
      stdValue: row.std_value,
      scanCount: row.scan_count,
      recentValues: (row.recent_values as number[]) ?? [],
    };
  }
  return result;
}

/**
 * Update baseline for a specific metric after a valid scan.
 */
export async function updateBaseline(
  userId: string,
  metric: string,
  newValue: number,
  config: PSLConfig
): Promise<UserBaseline> {
  const maxScans = config.baselineConfig.scan_count;

  // Fetch existing baseline
  const { data: existing } = await supabase
    .from('user_baselines')
    .select('*')
    .eq('user_id', userId)
    .eq('metric', metric)
    .maybeSingle();

  let recentValues: number[] = existing
    ? [...((existing.recent_values as number[]) ?? []), newValue]
    : [newValue];

  // Keep only last N values
  if (recentValues.length > maxScans) {
    recentValues = recentValues.slice(recentValues.length - maxScans);
  }

  const baselineValue = median(recentValues);
  const meanValue = mean(recentValues);
  const stdValue = std(recentValues, meanValue);

  const row = {
    user_id: userId,
    metric,
    baseline_value: baselineValue,
    mean_value: meanValue,
    std_value: stdValue,
    scan_count: recentValues.length,
    recent_values: recentValues,
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    await supabase
      .from('user_baselines')
      .update(row)
      .eq('id', existing.id);
  } else {
    await supabase
      .from('user_baselines')
      .insert(row);
  }

  return {
    metric,
    baselineValue,
    meanValue,
    stdValue,
    scanCount: recentValues.length,
    recentValues,
  };
}
