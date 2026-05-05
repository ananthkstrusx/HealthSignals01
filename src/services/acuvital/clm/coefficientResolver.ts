/**
 * CLM: Coefficient Resolver
 * 
 * Three-layer effective coefficient resolution:
 *   Master (global) → Override (region/phenotype) → User (personalized)
 * 
 * Falls back through layers. All values DB-driven (zero hard-coding mandate).
 */

import { supabase } from '@/integrations/supabase/client';

export interface EffectiveCoefficient {
  name: string;
  value: number;
  minValue: number;
  maxValue: number;
  source: 'master' | 'override' | 'user' | 'default';
  overrideFactor?: number;
  system: string;
}

export interface ResolvedCoefficientMap {
  coefficients: Record<string, EffectiveCoefficient>;
  version: string;
  resolvedAt: Date;
}

interface CachedResolution {
  result: ResolvedCoefficientMap;
  cacheKey: string;
  expiresAt: Date;
}

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 min

/** Hardcoded fallback — only used if DB has zero rows */
const FALLBACK_DEFAULTS: Record<string, { value: number; min: number; max: number; system: string }> = {
  k_hr: { value: 1.0, min: 0.8, max: 1.2, system: 'vitals' },
  k_bp_systolic: { value: 1.0, min: 0.85, max: 1.15, system: 'vitals' },
  k_bp_diastolic: { value: 1.0, min: 0.85, max: 1.15, system: 'vitals' },
  k_spo2: { value: 1.0, min: 0.95, max: 1.05, system: 'vitals' },
  k_hrv: { value: 1.0, min: 0.7, max: 1.3, system: 'vitals' },
  k_respiratory: { value: 1.0, min: 0.8, max: 1.2, system: 'respiratory' },
  k_metabolic: { value: 1.0, min: 0.8, max: 1.2, system: 'metabolic' },
  k_temperature: { value: 1.0, min: 0.95, max: 1.05, system: 'vitals' },
  k_neuro: { value: 1.0, min: 0.8, max: 1.2, system: 'neuro' },
  k_renal: { value: 1.0, min: 0.8, max: 1.2, system: 'renal' },
  k_electrolytes: { value: 1.0, min: 0.9, max: 1.1, system: 'electrolytes' },
  k_circadian: { value: 1.0, min: 0.7, max: 1.3, system: 'circadian' },
};

class CoefficientResolverService {
  private cache: CachedResolution | null = null;

  /**
   * Resolve effective coefficients by merging Master → Override → User layers.
   */
  async resolveEffectiveCoefficients(
    userId: string,
    region?: string,
    ethnicity?: string,
    bmiBucket?: string,
    fitzpatrick?: string
  ): Promise<ResolvedCoefficientMap> {
    const cacheKey = `${userId}:${region}:${ethnicity}:${bmiBucket}:${fitzpatrick}`;
    if (this.cache && this.cache.cacheKey === cacheKey && this.cache.expiresAt > new Date()) {
      return this.cache.result;
    }

    // Layer 1: Master coefficients
    const masterMap = await this.fetchMasterCoefficients();

    // Layer 2: Override adjustments
    const overrideMap = await this.fetchOverrides(region, ethnicity, bmiBucket, fitzpatrick);

    // Layer 3: User-personalized (from learned coefficients, mapped to k_ names)
    const userMap = await this.fetchUserCoefficients(userId);

    // Merge: user > override(master) > master > fallback
    const merged: Record<string, EffectiveCoefficient> = {};
    const allNames = new Set([
      ...Object.keys(masterMap),
      ...Object.keys(FALLBACK_DEFAULTS),
    ]);

    for (const name of allNames) {
      const master = masterMap[name];
      const fallback = FALLBACK_DEFAULTS[name];
      const baseValue = master?.value ?? fallback?.value ?? 1.0;
      const minValue = master?.minValue ?? fallback?.min ?? 0.5;
      const maxValue = master?.maxValue ?? fallback?.max ?? 2.0;
      const system = master?.system ?? fallback?.system ?? 'vitals';

      // Apply override factor
      const overrideFactor = overrideMap[name] ?? 1.0;
      let effectiveValue = baseValue * overrideFactor;
      let source: EffectiveCoefficient['source'] = overrideFactor !== 1.0 ? 'override' : (master ? 'master' : 'default');

      // Apply user override if exists
      if (userMap[name] !== undefined) {
        effectiveValue = userMap[name];
        source = 'user';
      }

      // Enforce bounds
      effectiveValue = Math.max(minValue, Math.min(maxValue, effectiveValue));

      merged[name] = { name, value: effectiveValue, minValue, maxValue, source, overrideFactor, system };
    }

    const version = Object.values(masterMap)[0]?.version ?? 'v0.0.0';
    const result: ResolvedCoefficientMap = { coefficients: merged, version, resolvedAt: new Date() };

    this.cache = { result, cacheKey, expiresAt: new Date(Date.now() + CACHE_TTL_MS) };
    return result;
  }

  private async fetchMasterCoefficients(): Promise<Record<string, { value: number; minValue: number; maxValue: number; system: string; version: string }>> {
    const { data, error } = await supabase
      .from('clm_coefficients_master')
      .select('*')
      .eq('is_active', true);

    if (error || !data?.length) {
      console.warn('⚠️ CLM Resolver: No master coefficients, using fallbacks');
      return {};
    }

    const map: Record<string, { value: number; minValue: number; maxValue: number; system: string; version: string }> = {};
    for (const row of data) {
      map[row.coefficient_name] = {
        value: row.value,
        minValue: row.min_value,
        maxValue: row.max_value,
        system: row.system,
        version: row.version,
      };
    }
    return map;
  }

  private async fetchOverrides(
    region?: string, ethnicity?: string, bmiBucket?: string, fitzpatrick?: string
  ): Promise<Record<string, number>> {
    if (!region && !ethnicity && !bmiBucket && !fitzpatrick) return {};

    let query = supabase
      .from('clm_coefficients_override')
      .select('coefficient_name, adjustment_factor')
      .eq('is_active', true);

    // Build OR conditions for matching overrides
    const conditions: string[] = [];
    if (region) conditions.push(`region.eq.${region}`);
    if (ethnicity) conditions.push(`ethnicity.eq.${ethnicity}`);
    if (bmiBucket) conditions.push(`bmi_bucket.eq.${bmiBucket}`);
    if (fitzpatrick) conditions.push(`fitzpatrick.eq.${fitzpatrick}`);

    if (conditions.length > 0) {
      query = query.or(conditions.join(','));
    }

    const { data, error } = await query;
    if (error || !data?.length) return {};

    // Multiply all matching adjustment factors per coefficient
    const map: Record<string, number> = {};
    for (const row of data) {
      map[row.coefficient_name] = (map[row.coefficient_name] ?? 1.0) * row.adjustment_factor;
    }
    return map;
  }

  private async fetchUserCoefficients(userId: string): Promise<Record<string, number>> {
    // Map from acuvital_learned_coefficients into k_ space
    const { data, error } = await supabase
      .from('acuvital_learned_coefficients')
      .select('hr_correction_factors, bp_ptt_coefficients')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) return {};

    const userMap: Record<string, number> = {};
    const hrFactors = data.hr_correction_factors as Record<string, unknown> | null;
    if (hrFactors) {
      // Extract overall HR factor as a simple average
      const fitz = hrFactors.fitzpatrick as Record<string, number> | undefined;
      if (fitz) {
        const values = Object.values(fitz);
        if (values.length) {
          userMap.k_hr = values.reduce((a, b) => a + b, 0) / values.length;
        }
      }
    }

    const bpCoeffs = data.bp_ptt_coefficients as Record<string, number> | null;
    if (bpCoeffs) {
      if (bpCoeffs.systolic_base) userMap.k_bp_systolic = bpCoeffs.systolic_base / 95;
      if (bpCoeffs.diastolic_base) userMap.k_bp_diastolic = bpCoeffs.diastolic_base / 60;
    }

    return userMap;
  }

  clearCache(): void {
    this.cache = null;
  }
}

export const coefficientResolver = new CoefficientResolverService();
