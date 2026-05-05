/**
 * Reset Engine
 * Handles calibration reset operations
 */

import { supabase } from '@/integrations/supabase/client';

export interface ResetOptions {
  category?: 'vitals' | 'metabolic' | 'electrolytes' | 'renal' | 'all';
  metricTypes?: string[];
  keepLabValues?: boolean;
}

export interface ResetResult {
  success: boolean;
  anchorsRemoved: number;
  errors?: string[];
}

export async function resetCalibration(
  userId: string,
  options: ResetOptions = { category: 'all' }
): Promise<ResetResult> {
  try {
    let query = supabase
      .from('acuvital_unified_anchors')
      .delete()
      .eq('user_id', userId);

    // Filter by category
    if (options.category && options.category !== 'all') {
      query = query.eq('metric_category', options.category);
    }

    // Filter by specific metric types
    if (options.metricTypes && options.metricTypes.length > 0) {
      query = query.in('metric_type', options.metricTypes);
    }

    // Optionally keep lab values
    if (options.keepLabValues) {
      query = query.neq('source_type', 'clinical');
    }

    const { data, error } = await query.select();

    if (error) throw error;

    // Dispatch reset event
    window.dispatchEvent(new CustomEvent('acuvital-calibration-reset', {
      detail: { userId, category: options.category }
    }));

    return {
      success: true,
      anchorsRemoved: data?.length || 0,
    };
  } catch (error) {
    console.error('Failed to reset calibration:', error);
    return {
      success: false,
      anchorsRemoved: 0,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

export async function softResetCalibration(
  userId: string,
  category: string
): Promise<ResetResult> {
  try {
    // Soft reset: mark anchors as inactive instead of deleting
    const { data, error } = await supabase
      .from('acuvital_unified_anchors')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('metric_category', category)
      .select();

    if (error) throw error;

    return {
      success: true,
      anchorsRemoved: data?.length || 0,
    };
  } catch (error) {
    console.error('Failed to soft reset calibration:', error);
    return {
      success: false,
      anchorsRemoved: 0,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

export async function reactivateCalibration(
  userId: string,
  category: string
): Promise<boolean> {
  try {
    await supabase
      .from('acuvital_unified_anchors')
      .update({ is_active: true, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('metric_category', category);

    return true;
  } catch (error) {
    console.error('Failed to reactivate calibration:', error);
    return false;
  }
}

// Additional exports for useCalibration hook compatibility
export interface ResetStatus {
  needsReset: boolean;
  message?: string;
  lastResetDate?: string;
}

export function requestRecalibration(userId: string): void {
  console.log(`Recalibration requested for ${userId}`);
  resetCalibration(userId);
}

export async function autoResetIfNeeded(userId: string, deviceSignature: string): Promise<boolean> {
  try {
    const { data: recentAnchors } = await supabase
      .from('acuvital_unified_anchors')
      .select('source_date')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('source_date', { ascending: false })
      .limit(1);

    if (!recentAnchors || recentAnchors.length === 0) {
      return false;
    }

    const lastCalibration = new Date(recentAnchors[0].source_date);
    const daysSinceCalibration = (Date.now() - lastCalibration.getTime()) / (1000 * 60 * 60 * 24);

    if (daysSinceCalibration > 90) {
      console.log(`Auto-resetting calibration for ${userId}: ${daysSinceCalibration.toFixed(0)} days old`);
      await resetCalibration(userId);
      return true;
    }

    return false;
  } catch (error) {
    console.error('Failed to check auto-reset:', error);
    return false;
  }
}

export function getResetStatus(userId: string): ResetStatus {
  return {
    needsReset: false,
    message: undefined,
    lastResetDate: undefined,
  };
}
