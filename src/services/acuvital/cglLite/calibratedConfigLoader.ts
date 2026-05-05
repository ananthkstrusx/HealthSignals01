/**
 * CAAE Calibrated Config Loader
 * 
 * Fetches active calibrated coefficient config from acuvital_caae_calibrated_config.
 * Same caching pattern as CGLConfigLoader (1h TTL).
 */

import { supabase } from '@/integrations/supabase/client';
import type { CalibratedCoefficientConfig } from './types';

interface CachedCalConfig {
  config: CalibratedCoefficientConfig;
  loadedAt: Date;
  expiresAt: Date;
}

const CACHE_TTL_MS = 60 * 60 * 1000;

class CalibratedConfigLoaderService {
  private cache: CachedCalConfig | null = null;

  async getActiveConfig(): Promise<CalibratedCoefficientConfig | null> {
    if (this.cache && this.cache.expiresAt > new Date()) {
      return this.cache.config;
    }

    const { data, error } = await supabase
      .from('acuvital_caae_calibrated_config')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      console.warn('⚠️ CalibratedConfigLoader: DB error:', error.message);
      return null;
    }

    if (!data) {
      console.log('📊 CalibratedConfigLoader: No active config found');
      return null;
    }

    const config: CalibratedCoefficientConfig = {
      id: data.id,
      isActive: data.is_active ?? true,
      configVersion: data.config_version,
      coefficientClamp: data.coefficient_clamp as unknown as { min: number; max: number },
      confidenceGate: Number(data.confidence_gate),
      outputDeviationEpsilon: Number(data.output_deviation_epsilon),
      learningRateCal: Number(data.learning_rate_cal),
      syntheticAnchorLambda: Number(data.synthetic_anchor_lambda),
      systemDampening: data.system_dampening as unknown as Record<string, number>,
      reconciliationEnabled: data.reconciliation_enabled ?? true,
    };

    this.cache = {
      config,
      loadedAt: new Date(),
      expiresAt: new Date(Date.now() + CACHE_TTL_MS),
    };

    console.log('✅ CalibratedConfigLoader: Loaded config', config.configVersion);
    return config;
  }

  async refreshCache(): Promise<CalibratedCoefficientConfig | null> {
    this.cache = null;
    return this.getActiveConfig();
  }

  clearCache(): void {
    this.cache = null;
  }
}

export const calibratedConfigLoader = new CalibratedConfigLoaderService();
