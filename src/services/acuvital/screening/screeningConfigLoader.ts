/**
 * PSL/IADL: Screening Configuration Loader
 * 
 * Fetches active config from psl_screening_config and caches with TTL.
 * Same pattern as cglConfigLoader — zero hard-coding.
 */

import { supabase } from '@/integrations/supabase/client';
import type { PSLConfig } from './types';

interface CachedConfig {
  config: PSLConfig;
  expiresAt: Date;
}

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

class ScreeningConfigLoaderService {
  private cache: CachedConfig | null = null;

  async getActiveConfig(): Promise<PSLConfig | null> {
    if (this.cache && this.cache.expiresAt > new Date()) {
      return this.cache.config;
    }

    const { data, error } = await supabase
      .from('psl_screening_config')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      console.warn('⚠️ ScreeningConfigLoader: DB error:', error.message);
      return null;
    }
    if (!data) {
      console.log('📊 ScreeningConfigLoader: No active config found');
      return null;
    }

    const config: PSLConfig = {
      id: data.id,
      configVersion: data.config_version,
      confidenceWeights: data.confidence_weights as any,
      confidenceGates: data.confidence_gates as any,
      riskBands: data.risk_bands as any,
      riskFusionWeights: data.risk_fusion_weights as any,
      spikeThresholds: data.spike_thresholds as any,
      spikeWeights: data.spike_weights as any,
      multiSignalPatterns: data.multi_signal_patterns as any,
      temporalRules: data.temporal_rules as any,
      baselineConfig: data.baseline_config as any,
      anomalyConfidenceFilter: data.anomaly_confidence_filter as any,
      cohortDistributions: data.cohort_distributions as any,
      distributionBlend: data.distribution_blend as any,
      testingOverrides: data.testing_overrides as any,
    };

    this.cache = {
      config,
      expiresAt: new Date(Date.now() + CACHE_TTL_MS),
    };

    console.log('✅ ScreeningConfigLoader: Loaded config', config.configVersion);
    return config;
  }

  clearCache(): void {
    this.cache = null;
  }
}

export const screeningConfigLoader = new ScreeningConfigLoaderService();
