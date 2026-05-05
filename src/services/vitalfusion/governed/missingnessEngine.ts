/**
 * Missingness Engine
 * Implements realistic data missingness patterns for synthetic data
 * 
 * Patterns modeled:
 * - Random missingness (MCAR)
 * - Correlated missingness by age, ethnicity, metabolic state (MAR)
 * - Sensor/wearable failures
 * - Dropout periods
 */

import {
  GovernedAgeBand,
  Ethnicity,
  StabilityProfile,
  LongitudinalTimepoint,
} from '@/types/governedSyntheticData';

/**
 * Missingness configuration
 */
interface MissingnessConfig {
  // Random missingness rate (MCAR)
  random_rate: number;
  
  // Correlated missingness by demographics
  age_correlated: Record<GovernedAgeBand, number>;
  ethnicity_correlated: Record<Ethnicity, number>;
  
  // Stability-based missingness
  stability_correlated: Record<StabilityProfile, number>;
  
  // Sensor failure parameters
  sensor_failure_probability: number;
  sensor_failure_duration_days: [number, number];
  
  // Complete dropout periods
  dropout_probability: number;
  dropout_duration_days: [number, number];
}

const DEFAULT_MISSINGNESS_CONFIG: MissingnessConfig = {
  random_rate: 0.03,  // 3% random missing
  
  age_correlated: {
    '16-25': 0.05,  // Young adults may skip readings
    '26-40': 0.03,
    '41-55': 0.02,
    '56-70': 0.04,  // More health events
    '71-79': 0.08,
    '80-95+': 0.15,  // Elderly have more missingness
  },
  
  ethnicity_correlated: {
    'indian_south_asian': 0.04,
    'asian_east_asian': 0.03,
    'american_caucasian': 0.02,
    'middle_eastern_mena': 0.05,
  },
  
  stability_correlated: {
    'stable': 0.02,
    'slowly_drifting': 0.03,
    'episodic_instability': 0.08,  // Health events cause gaps
    'highly_volatile': 0.12,
  },
  
  sensor_failure_probability: 0.001,  // Per reading
  sensor_failure_duration_days: [1, 7],
  
  dropout_probability: 0.02,  // Per month
  dropout_duration_days: [3, 21],
};

/**
 * Feature-specific missingness rates
 */
interface FeatureMissingnessRates {
  vitals: number;         // Hourly - most complete
  metabolic: number;      // Weekly/monthly - more missing
  lipids: number;         // Monthly - frequent gaps
  electrolytes: number;   // Weekly/monthly
  renal: number;          // Monthly
  neuro_circadian: number; // Daily aggregates
}

const FEATURE_MISSINGNESS_RATES: FeatureMissingnessRates = {
  vitals: 0.05,
  metabolic: 0.15,
  lipids: 0.20,
  electrolytes: 0.18,
  renal: 0.12,
  neuro_circadian: 0.08,
};

/**
 * Sensor failure state
 */
interface SensorFailureState {
  is_failing: boolean;
  failure_start_day: number;
  failure_end_day: number;
  affected_features: string[];
}

/**
 * Missingness engine for generating realistic missing data patterns
 */
export class MissingnessEngine {
  private config: MissingnessConfig;
  private seed: number;
  private sensorFailureState: SensorFailureState;
  private dropoutPeriods: Array<{ start: number; end: number }>;

  constructor(seed: number, config: Partial<MissingnessConfig> = {}) {
    this.config = { ...DEFAULT_MISSINGNESS_CONFIG, ...config };
    this.seed = seed;
    this.sensorFailureState = {
      is_failing: false,
      failure_start_day: -1,
      failure_end_day: -1,
      affected_features: [],
    };
    this.dropoutPeriods = [];
  }

  /**
   * Seeded random number generator
   */
  private random(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }

  /**
   * Initialize dropout periods for timeline
   */
  initializeDropoutPeriods(timelineDays: number): void {
    this.dropoutPeriods = [];
    const months = timelineDays / 30;

    for (let month = 0; month < months; month++) {
      if (this.random() < this.config.dropout_probability) {
        const startDay = month * 30 + Math.floor(this.random() * 30);
        const duration = this.config.dropout_duration_days[0] +
          Math.floor(this.random() * (this.config.dropout_duration_days[1] - this.config.dropout_duration_days[0]));
        
        this.dropoutPeriods.push({
          start: startDay,
          end: Math.min(startDay + duration, timelineDays),
        });
      }
    }
  }

  /**
   * Check if day is in dropout period
   */
  isInDropoutPeriod(day: number): boolean {
    return this.dropoutPeriods.some(p => day >= p.start && day <= p.end);
  }

  /**
   * Update sensor failure state
   */
  updateSensorFailureState(day: number, timelineDays: number): void {
    // Check if current failure has ended
    if (this.sensorFailureState.is_failing && day > this.sensorFailureState.failure_end_day) {
      this.sensorFailureState.is_failing = false;
    }

    // Check for new failure
    if (!this.sensorFailureState.is_failing && this.random() < this.config.sensor_failure_probability) {
      const duration = this.config.sensor_failure_duration_days[0] +
        Math.floor(this.random() * (this.config.sensor_failure_duration_days[1] - this.config.sensor_failure_duration_days[0]));
      
      this.sensorFailureState = {
        is_failing: true,
        failure_start_day: day,
        failure_end_day: Math.min(day + duration, timelineDays),
        affected_features: this.selectAffectedFeatures(),
      };
    }
  }

  /**
   * Select which features are affected by sensor failure
   */
  private selectAffectedFeatures(): string[] {
    const features = ['vitals', 'metabolic', 'lipids', 'electrolytes', 'renal', 'neuro_circadian'];
    const affected: string[] = [];

    // Sensor failures usually affect related features together
    if (this.random() < 0.6) {
      // Wearable failure - affects vitals and circadian
      affected.push('vitals', 'neuro_circadian');
    } else if (this.random() < 0.5) {
      // Lab integration failure - affects blood markers
      affected.push('metabolic', 'lipids', 'electrolytes', 'renal');
    } else {
      // Random single feature
      affected.push(features[Math.floor(this.random() * features.length)]);
    }

    return affected;
  }

  /**
   * Calculate combined missingness probability for a timepoint
   */
  calculateMissingnessProbability(
    ageBand: GovernedAgeBand,
    ethnicity: Ethnicity,
    stabilityProfile: StabilityProfile,
    day: number,
    featureDomain: keyof FeatureMissingnessRates
  ): { is_missing: boolean; reason: LongitudinalTimepoint['missing_reason'] } {
    // Check dropout period first
    if (this.isInDropoutPeriod(day)) {
      return { is_missing: true, reason: 'dropout' };
    }

    // Check sensor failure
    if (this.sensorFailureState.is_failing && 
        this.sensorFailureState.affected_features.includes(featureDomain)) {
      return { is_missing: true, reason: 'sensor_failure' };
    }

    // Calculate correlated missingness
    const ageMissingness = this.config.age_correlated[ageBand];
    const ethnicityMissingness = this.config.ethnicity_correlated[ethnicity];
    const stabilityMissingness = this.config.stability_correlated[stabilityProfile];
    const featureMissingness = FEATURE_MISSINGNESS_RATES[featureDomain];

    // Combine probabilities (not additive - use max with some combination)
    const correlatedProbability = Math.max(
      ageMissingness,
      ethnicityMissingness,
      stabilityMissingness
    ) * featureMissingness;

    // Check correlated missingness
    if (this.random() < correlatedProbability) {
      return { is_missing: true, reason: 'correlated' };
    }

    // Check random missingness
    if (this.random() < this.config.random_rate) {
      return { is_missing: true, reason: 'random' };
    }

    return { is_missing: false, reason: undefined };
  }

  /**
   * Apply missingness to a timepoint
   */
  applyMissingness(
    timepoint: LongitudinalTimepoint,
    ageBand: GovernedAgeBand,
    ethnicity: Ethnicity,
    stabilityProfile: StabilityProfile
  ): LongitudinalTimepoint {
    const result = { ...timepoint };

    // Update sensor state
    this.updateSensorFailureState(timepoint.day, 730);  // Assume 2 year timeline

    // Check each feature domain
    const domains: Array<keyof FeatureMissingnessRates> = [
      'vitals', 'metabolic', 'lipids', 'electrolytes', 'renal', 'neuro_circadian'
    ];

    for (const domain of domains) {
      const { is_missing, reason } = this.calculateMissingnessProbability(
        ageBand, ethnicity, stabilityProfile, timepoint.day, domain
      );

      if (is_missing) {
        // Clear the feature domain data
        switch (domain) {
          case 'vitals':
            result.vitals = {};
            break;
          case 'metabolic':
            result.metabolic = undefined;
            break;
          case 'lipids':
            result.lipids = undefined;
            break;
          case 'electrolytes':
            result.electrolytes = undefined;
            break;
          case 'renal':
            result.renal = undefined;
            break;
          case 'neuro_circadian':
            result.neuro_circadian = undefined;
            break;
        }

        result.is_missing = true;
        result.missing_reason = reason;
      }
    }

    return result;
  }

  /**
   * Generate missingness pattern for elderly with additional considerations
   */
  applyElderlyMissingness(
    timepoint: LongitudinalTimepoint,
    exactAge: number,
    frailtyScore: number
  ): LongitudinalTimepoint {
    if (exactAge < 80) return timepoint;

    const result = { ...timepoint };

    // Elderly have additional missingness factors
    const additionalMissingness = 0.02 * (exactAge - 80) + 0.03 * frailtyScore;

    // Higher chance of hospitalization gaps
    if (this.random() < additionalMissingness * 0.1) {
      // Complete gap for hospitalization
      result.vitals = {};
      result.metabolic = undefined;
      result.lipids = undefined;
      result.electrolytes = undefined;
      result.renal = undefined;
      result.neuro_circadian = undefined;
      result.is_missing = true;
      result.missing_reason = 'dropout';
    }
    // Partial missingness due to care transitions
    else if (this.random() < additionalMissingness) {
      // Random subset missing
      if (this.random() < 0.5) result.metabolic = undefined;
      if (this.random() < 0.5) result.lipids = undefined;
      if (this.random() < 0.3) result.electrolytes = undefined;
      result.is_missing = true;
      result.missing_reason = 'correlated';
    }

    return result;
  }

  /**
   * Get missingness statistics for generated data
   */
  getMissingnessStatistics(timepoints: LongitudinalTimepoint[]): {
    total_timepoints: number;
    missing_count: number;
    missing_rate: number;
    by_reason: Record<string, number>;
    by_domain: Record<string, number>;
  } {
    const stats = {
      total_timepoints: timepoints.length,
      missing_count: 0,
      missing_rate: 0,
      by_reason: {} as Record<string, number>,
      by_domain: {} as Record<string, number>,
    };

    for (const tp of timepoints) {
      if (tp.is_missing) {
        stats.missing_count++;
        const reason = tp.missing_reason || 'unknown';
        stats.by_reason[reason] = (stats.by_reason[reason] || 0) + 1;
      }

      // Check each domain
      if (!tp.vitals || Object.keys(tp.vitals).length === 0) {
        stats.by_domain['vitals'] = (stats.by_domain['vitals'] || 0) + 1;
      }
      if (!tp.metabolic) {
        stats.by_domain['metabolic'] = (stats.by_domain['metabolic'] || 0) + 1;
      }
      if (!tp.lipids) {
        stats.by_domain['lipids'] = (stats.by_domain['lipids'] || 0) + 1;
      }
      if (!tp.electrolytes) {
        stats.by_domain['electrolytes'] = (stats.by_domain['electrolytes'] || 0) + 1;
      }
      if (!tp.renal) {
        stats.by_domain['renal'] = (stats.by_domain['renal'] || 0) + 1;
      }
      if (!tp.neuro_circadian) {
        stats.by_domain['neuro_circadian'] = (stats.by_domain['neuro_circadian'] || 0) + 1;
      }
    }

    stats.missing_rate = stats.missing_count / stats.total_timepoints;

    return stats;
  }
}
