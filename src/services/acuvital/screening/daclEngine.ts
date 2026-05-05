/**
 * DACL: Disease & Anthropometry Context Layer
 * 
 * Region/ethnicity-aware disease priors + contextual BMI classification.
 * Adjusts population risk scores with bounded multiplicative scaling.
 * Does NOT affect anomaly detection (per spec).
 */

import { supabase } from '@/integrations/supabase/client';
import type { RiskResult, RiskLevel } from './types';

// ─── Types ───

export interface DiseasePrior {
  condition: string;
  priorMultiplier: number;
  bmiThresholdOverride: number | null;
  metricWeights: Record<string, number>;
}

export interface DACLConfig {
  max_amplification: number;
  bmi_bands: Record<string, number>;
  enabled: boolean;
}

export type BMIContext = 'underweight' | 'normal' | 'overweight' | 'obese';

export interface DACLResult {
  baseRiskLevel: RiskLevel;
  baseRiskScore: number;
  adjustedRiskLevel: RiskLevel;
  adjustedRiskScore: number;
  priorsApplied: DiseasePrior[];
  bmiContext: BMIContext;
  amplificationCapped: boolean;
  enabled: boolean;
}

// ─── Cache ───

interface CachedPriors {
  key: string;
  priors: DiseasePrior[];
  expiresAt: Date;
}

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
let priorsCache: CachedPriors | null = null;

// ─── Disease Priors Loader ───

export async function loadDiseasePriors(
  region: string | undefined,
  ethnicity: string | undefined
): Promise<DiseasePrior[]> {
  if (!region && !ethnicity) return [];

  const cacheKey = `${region ?? 'any'}:${ethnicity ?? 'any'}`;
  if (priorsCache && priorsCache.key === cacheKey && priorsCache.expiresAt > new Date()) {
    return priorsCache.priors;
  }

  try {
    let query = supabase
      .from('disease_priors')
      .select('*')
      .eq('is_active', true);

    if (region) query = query.eq('region', region);
    if (ethnicity) query = query.eq('ethnicity', ethnicity);

    const { data, error } = await query;
    if (error || !data) {
      console.warn('⚠️ DACL: Failed to load priors:', error?.message);
      return [];
    }

    const priors: DiseasePrior[] = data.map(d => ({
      condition: d.condition,
      priorMultiplier: Number(d.prior_multiplier),
      bmiThresholdOverride: d.bmi_threshold_override ? Number(d.bmi_threshold_override) : null,
      metricWeights: (d.metric_weights as Record<string, number>) ?? {},
    }));

    priorsCache = { key: cacheKey, priors, expiresAt: new Date(Date.now() + CACHE_TTL_MS) };
    return priors;
  } catch (e) {
    console.warn('⚠️ DACL: Error loading priors:', e);
    return [];
  }
}

// ─── BMI Context Classification ───

export function classifyBMIContext(
  bmi: number | undefined,
  region: string | undefined,
  daclConfig: DACLConfig
): BMIContext {
  if (bmi == null) return 'normal';

  const bands = daclConfig.bmi_bands;
  const isAsianRegion = region === 'Asia';

  const normalThreshold = isAsianRegion ? (bands.asian_normal ?? 23) : (bands.normal ?? 25);
  const overweightThreshold = isAsianRegion ? (bands.asian_overweight ?? 27.5) : (bands.overweight ?? 30);
  const obeseThreshold = bands.obese ?? 35;
  const underweightThreshold = bands.underweight ?? 18.5;

  if (bmi < underweightThreshold) return 'underweight';
  if (bmi < normalThreshold) return 'normal';
  if (bmi < overweightThreshold) return 'overweight';
  return 'obese';
}

// ─── DACL Risk Adjustment ───

export function applyDACLAdjustment(
  riskResult: RiskResult,
  priors: DiseasePrior[],
  bmi: number | undefined,
  region: string | undefined,
  daclConfig: DACLConfig
): DACLResult {
  if (!daclConfig.enabled || priors.length === 0) {
    return {
      baseRiskLevel: riskResult.level,
      baseRiskScore: riskResult.score,
      adjustedRiskLevel: riskResult.level,
      adjustedRiskScore: riskResult.score,
      priorsApplied: [],
      bmiContext: classifyBMIContext(bmi, region, daclConfig),
      amplificationCapped: false,
      enabled: daclConfig.enabled,
    };
  }

  // Compute combined multiplier from all matching priors
  let combinedMultiplier = 1.0;
  for (const prior of priors) {
    combinedMultiplier *= prior.priorMultiplier;
  }

  // Cap amplification
  const maxAmp = daclConfig.max_amplification;
  const capped = combinedMultiplier > maxAmp;
  combinedMultiplier = Math.min(combinedMultiplier, maxAmp);

  // Apply to risk score (lower score = higher risk in our percentile system)
  // Multiplier > 1 should LOWER the score to indicate higher risk
  const adjustedScore = riskResult.score / combinedMultiplier;
  const adjustedLevel = scoreToRiskLevel(adjustedScore);

  const bmiContext = classifyBMIContext(bmi, region, daclConfig);

  return {
    baseRiskLevel: riskResult.level,
    baseRiskScore: riskResult.score,
    adjustedRiskLevel: adjustedLevel,
    adjustedRiskScore: adjustedScore,
    priorsApplied: priors,
    bmiContext,
    amplificationCapped: capped,
    enabled: true,
  };
}

// ─── Risk Level from Score ───

function scoreToRiskLevel(score: number): RiskLevel {
  // Same bands as riskEngine — score is a percentile-like fusion value
  if (score > 75) return 'low';
  if (score > 40) return 'moderate';
  if (score > 20) return 'elevated';
  return 'high';
}
