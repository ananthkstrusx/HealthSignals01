/**
 * CDAS: Alert Configuration Loader
 * 
 * Fetches active screening_alert_config from DB and caches with TTL.
 */

import { supabase } from '@/integrations/supabase/client';

export interface AlertConfig {
  id: string;
  suppressionWindowHours: number;
  escalationScanThreshold: number;
  lowConfidenceSuppressThreshold: number;
  escalationRules: Record<string, any>;
  suppressionRules: Record<string, any>;
  configVersion: string;
}

interface CachedAlertConfig {
  config: AlertConfig;
  expiresAt: Date;
}

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

class AlertConfigLoaderService {
  private cache: CachedAlertConfig | null = null;

  async getActiveConfig(): Promise<AlertConfig | null> {
    if (this.cache && this.cache.expiresAt > new Date()) {
      return this.cache.config;
    }

    try {
      const { data, error } = await supabase
        .from('screening_alert_config')
        .select('*')
        .eq('is_active', true)
        .maybeSingle();

      if (error || !data) {
        console.warn('⚠️ AlertConfigLoader: Failed to load:', error?.message);
        return null;
      }

      const config: AlertConfig = {
        id: data.id,
        suppressionWindowHours: data.suppression_window_hours ?? 24,
        escalationScanThreshold: data.escalation_scan_threshold ?? 3,
        lowConfidenceSuppressThreshold: Number(data.low_confidence_suppress_threshold ?? 0.6),
        escalationRules: (data.escalation_rules as Record<string, any>) ?? {},
        suppressionRules: (data.suppression_rules as Record<string, any>) ?? {},
        configVersion: data.config_version,
      };

      this.cache = { config, expiresAt: new Date(Date.now() + CACHE_TTL_MS) };
      return config;
    } catch (e) {
      console.warn('⚠️ AlertConfigLoader: Error:', e);
      return null;
    }
  }

  clearCache(): void {
    this.cache = null;
  }
}

export const alertConfigLoader = new AlertConfigLoaderService();
