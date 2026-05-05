/**
 * CGL-Lite: Configuration Loader
 * 
 * Fetches the active CGL config from acuvital_cgl_config and caches it.
 * Same caching pattern as CoefficientLoaderService.
 */

import { supabase } from '@/integrations/supabase/client';
import type { CGLConfig } from './types';

interface CachedConfig {
  config: CGLConfig;
  loadedAt: Date;
  expiresAt: Date;
}

// Cache TTL: 1 hour (same as coefficient loader)
const CACHE_TTL_MS = 60 * 60 * 1000;

class CGLConfigLoaderService {
  private cache: CachedConfig | null = null;

  /**
   * Get the active CGL config. Returns cached if valid, otherwise fetches from DB.
   * Returns null if no active config exists (CGL overlay should be skipped).
   */
  async getActiveConfig(): Promise<CGLConfig | null> {
    if (this.cache && this.cache.expiresAt > new Date()) {
      return this.cache.config;
    }

    const { data, error } = await supabase
      .from('acuvital_cgl_config')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      console.warn('⚠️ CGLConfigLoader: DB error, skipping overlay:', error.message);
      return null;
    }

    if (!data) {
      console.log('📊 CGLConfigLoader: No active CGL config found');
      return null;
    }

    const config: CGLConfig = {
      id: data.id,
      configVersion: data.config_version,
      adjustmentLimits: data.adjustment_limits as Record<string, number>,
      confidenceThresholds: data.confidence_thresholds as Record<string, number>,
      metricCategoryMap: data.metric_category_map as Record<string, string>,
      regionBiases: data.region_biases as Record<string, Record<string, number>>,
      phenotypeBiases: data.phenotype_biases as Record<string, Record<string, number>>,
      calibratedModePolicy: (data as Record<string, unknown>).calibrated_mode_policy as { enabled: boolean; config_id?: string } | undefined,
    };

    this.cache = {
      config,
      loadedAt: new Date(),
      expiresAt: new Date(Date.now() + CACHE_TTL_MS),
    };

    console.log('✅ CGLConfigLoader: Loaded config', config.configVersion);
    return config;
  }

  /**
   * Get the category for a metric name, using the DB-defined mapping.
   */
  getCategoryForMetric(config: CGLConfig, metricName: string): string | null {
    return config.metricCategoryMap[metricName] ?? null;
  }

  /**
   * Get the adjustment limit for a specific metric.
   */
  getAdjustmentLimit(config: CGLConfig, metricName: string): number | null {
    const category = this.getCategoryForMetric(config, metricName);
    if (!category) return null;
    return config.adjustmentLimits[category] ?? null;
  }

  /**
   * Get the confidence threshold for a specific metric.
   */
  getConfidenceThreshold(config: CGLConfig, metricName: string): number | null {
    const category = this.getCategoryForMetric(config, metricName);
    if (!category) return null;
    return config.confidenceThresholds[category] ?? null;
  }

  /**
   * Get region bias corrections for a given region key.
   */
  getRegionBias(config: CGLConfig, regionKey: string): Record<string, number> | null {
    return config.regionBiases[regionKey] ?? null;
  }

  /**
   * Get phenotype bias corrections for a given phenotype key.
   */
  getPhenotypeBias(config: CGLConfig, phenotypeKey: string): Record<string, number> | null {
    return config.phenotypeBiases[phenotypeKey] ?? null;
  }

  /**
   * Force refresh from database.
   */
  async refreshCache(): Promise<CGLConfig | null> {
    this.cache = null;
    return this.getActiveConfig();
  }

  /**
   * Clear the cache (e.g., on logout).
   */
  clearCache(): void {
    this.cache = null;
  }
}

// Singleton
export const cglConfigLoader = new CGLConfigLoaderService();
