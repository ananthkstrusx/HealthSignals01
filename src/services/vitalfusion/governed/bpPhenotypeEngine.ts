/**
 * Blood Pressure Phenotype Engine
 * Models all BP phenotypes with longitudinal, circadian, and positional dynamics
 */

import {
  BPPhenotype,
  LongitudinalTimepoint,
  VitalsFeatures,
  EthnicityBaseline,
  StabilityProfile,
} from '@/types/governedSyntheticData';

/**
 * BP phenotype configuration
 */
interface BPPhenotypeConfig {
  sbp_range: [number, number];
  dbp_range: [number, number];
  nocturnal_dip_percent: [number, number];
  orthostatic_sbp_change: [number, number];
  orthostatic_dbp_change: [number, number];
  medication_probability: number;
  min_medications: number;
  variability_factor: number;
}

export const BP_PHENOTYPE_CONFIGS: Record<BPPhenotype, BPPhenotypeConfig> = {
  normotensive: {
    sbp_range: [100, 129],
    dbp_range: [60, 84],
    nocturnal_dip_percent: [10, 20],
    orthostatic_sbp_change: [-8, 8],
    orthostatic_dbp_change: [-5, 5],
    medication_probability: 0,
    min_medications: 0,
    variability_factor: 1.0,
  },

  stage1_hypertension: {
    sbp_range: [130, 139],
    dbp_range: [80, 89],
    nocturnal_dip_percent: [5, 15],
    orthostatic_sbp_change: [-10, 5],
    orthostatic_dbp_change: [-5, 3],
    medication_probability: 0.4,
    min_medications: 0,
    variability_factor: 1.2,
  },

  stage2_3_hypertension: {
    sbp_range: [140, 179],
    dbp_range: [90, 119],
    nocturnal_dip_percent: [0, 10],
    orthostatic_sbp_change: [-15, 0],
    orthostatic_dbp_change: [-8, 0],
    medication_probability: 0.8,
    min_medications: 1,
    variability_factor: 1.5,
  },

  resistant_hypertension: {
    sbp_range: [150, 190],
    dbp_range: [95, 120],
    nocturnal_dip_percent: [0, 5],
    orthostatic_sbp_change: [-20, -5],
    orthostatic_dbp_change: [-10, -2],
    medication_probability: 1.0,
    min_medications: 3,
    variability_factor: 1.8,
  },

  chronic_hypotension: {
    sbp_range: [85, 99],
    dbp_range: [50, 64],
    nocturnal_dip_percent: [5, 15],
    orthostatic_sbp_change: [-5, 5],
    orthostatic_dbp_change: [-3, 3],
    medication_probability: 0.1,
    min_medications: 0,
    variability_factor: 1.1,
  },

  orthostatic_hypotension: {
    sbp_range: [110, 140],
    dbp_range: [70, 90],
    nocturnal_dip_percent: [8, 18],
    orthostatic_sbp_change: [-40, -20],  // Large drop on standing
    orthostatic_dbp_change: [-15, -5],
    medication_probability: 0.3,
    min_medications: 0,
    variability_factor: 1.4,
  },

  nocturnal_non_dipper: {
    sbp_range: [130, 155],
    dbp_range: [80, 100],
    nocturnal_dip_percent: [0, 5],  // Minimal dipping
    orthostatic_sbp_change: [-10, 5],
    orthostatic_dbp_change: [-5, 3],
    medication_probability: 0.5,
    min_medications: 0,
    variability_factor: 1.3,
  },

  reverse_dipper: {
    sbp_range: [125, 150],
    dbp_range: [78, 95],
    nocturnal_dip_percent: [-15, -5],  // NEGATIVE = increase at night
    orthostatic_sbp_change: [-12, 0],
    orthostatic_dbp_change: [-6, 0],
    medication_probability: 0.6,
    min_medications: 0,
    variability_factor: 1.4,
  },
};

/**
 * Circadian BP pattern parameters
 */
interface CircadianPattern {
  morning_surge_hour: number;
  morning_surge_magnitude: number;
  afternoon_dip_hour: number;
  afternoon_dip_magnitude: number;
  nocturnal_start_hour: number;
  nocturnal_end_hour: number;
}

const DEFAULT_CIRCADIAN: CircadianPattern = {
  morning_surge_hour: 7,
  morning_surge_magnitude: 15,
  afternoon_dip_hour: 14,
  afternoon_dip_magnitude: 5,
  nocturnal_start_hour: 23,
  nocturnal_end_hour: 6,
};

/**
 * Generate circadian BP modifier for given hour
 */
export function getCircadianModifier(
  hour: number,
  bpPhenotype: BPPhenotype,
  dippingPercent: number
): { sbp_mod: number; dbp_mod: number } {
  const pattern = DEFAULT_CIRCADIAN;
  const config = BP_PHENOTYPE_CONFIGS[bpPhenotype];

  let sbpMod = 0;
  let dbpMod = 0;

  // Nocturnal period
  if (hour >= pattern.nocturnal_start_hour || hour < pattern.nocturnal_end_hour) {
    // Apply dipping (or reverse dipping)
    sbpMod = -dippingPercent * 0.8;  // SBP drops more
    dbpMod = -dippingPercent * 0.6;  // DBP drops less
  }
  // Morning surge
  else if (hour >= pattern.nocturnal_end_hour && hour <= pattern.morning_surge_hour + 2) {
    const surgeProgress = (hour - pattern.nocturnal_end_hour) / (pattern.morning_surge_hour + 2 - pattern.nocturnal_end_hour);
    sbpMod = pattern.morning_surge_magnitude * surgeProgress * config.variability_factor;
    dbpMod = pattern.morning_surge_magnitude * 0.6 * surgeProgress * config.variability_factor;
  }
  // Afternoon dip
  else if (hour >= pattern.afternoon_dip_hour - 1 && hour <= pattern.afternoon_dip_hour + 2) {
    sbpMod = -pattern.afternoon_dip_magnitude;
    dbpMod = -pattern.afternoon_dip_magnitude * 0.5;
  }

  return { sbp_mod: Math.round(sbpMod), dbp_mod: Math.round(dbpMod) };
}

/**
 * Generate positional BP change
 */
export function getPositionalChange(
  position: 'supine' | 'standing' | 'seated',
  previousPosition: 'supine' | 'standing' | 'seated' | null,
  bpPhenotype: BPPhenotype,
  seed: number
): { sbp_change: number; dbp_change: number } {
  const config = BP_PHENOTYPE_CONFIGS[bpPhenotype];
  
  // Seeded random for reproducibility
  const random = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };

  // No change if position unchanged or no previous
  if (!previousPosition || position === previousPosition) {
    return { sbp_change: 0, dbp_change: 0 };
  }

  // Standing from supine/seated - apply orthostatic change
  if (position === 'standing' && (previousPosition === 'supine' || previousPosition === 'seated')) {
    const sbpRange = config.orthostatic_sbp_change;
    const dbpRange = config.orthostatic_dbp_change;
    
    const sbpChange = sbpRange[0] + random() * (sbpRange[1] - sbpRange[0]);
    const dbpChange = dbpRange[0] + random() * (dbpRange[1] - dbpRange[0]);

    // Supine to standing is more pronounced than seated to standing
    const multiplier = previousPosition === 'supine' ? 1.2 : 1.0;

    return {
      sbp_change: Math.round(sbpChange * multiplier),
      dbp_change: Math.round(dbpChange * multiplier),
    };
  }

  // Supine from standing - recovery
  if (position === 'supine' && previousPosition === 'standing') {
    return {
      sbp_change: Math.round(-config.orthostatic_sbp_change[0] * 0.8),
      dbp_change: Math.round(-config.orthostatic_dbp_change[0] * 0.8),
    };
  }

  return { sbp_change: 0, dbp_change: 0 };
}

/**
 * Generate base BP values for phenotype
 */
export function generateBaseBP(
  bpPhenotype: BPPhenotype,
  baseline: EthnicityBaseline,
  seed: number
): { sbp: number; dbp: number } {
  const config = BP_PHENOTYPE_CONFIGS[bpPhenotype];
  
  // Seeded random
  const random = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };

  // Generate within phenotype range, influenced by ethnicity baseline
  const sbpRange = config.sbp_range;
  const dbpRange = config.dbp_range;

  // Blend phenotype range with ethnicity baseline
  const ethnicityWeight = 0.3;
  
  const sbpFromPhenotype = sbpRange[0] + random() * (sbpRange[1] - sbpRange[0]);
  const dbpFromPhenotype = dbpRange[0] + random() * (dbpRange[1] - dbpRange[0]);

  const sbp = Math.round(
    sbpFromPhenotype * (1 - ethnicityWeight) + 
    baseline.vitals.sbp_base * ethnicityWeight
  );
  
  const dbp = Math.round(
    dbpFromPhenotype * (1 - ethnicityWeight) + 
    baseline.vitals.dbp_base * ethnicityWeight
  );

  // Ensure physiological validity (SBP > DBP + 20)
  const validSbp = Math.max(sbp, dbp + 25);

  return { sbp: validSbp, dbp };
}

/**
 * Generate dipping percentage for individual
 */
export function generateDippingPercent(
  bpPhenotype: BPPhenotype,
  seed: number
): number {
  const config = BP_PHENOTYPE_CONFIGS[bpPhenotype];
  const [min, max] = config.nocturnal_dip_percent;
  
  // Seeded random
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  const random = seed / 0x7fffffff;

  return min + random * (max - min);
}

/**
 * Apply stability profile variance to BP
 */
export function applyBPVariance(
  sbp: number,
  dbp: number,
  stabilityProfile: StabilityProfile,
  dayOfTimeline: number,
  seed: number
): { sbp: number; dbp: number } {
  // Seeded random
  const random = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed / 0x7fffffff) * 2 - 1; // -1 to 1
  };

  let variance: number;
  let drift: number;

  switch (stabilityProfile) {
    case 'stable':
      variance = 3;
      drift = 0;
      break;
    case 'slowly_drifting':
      variance = 5;
      drift = Math.sin(dayOfTimeline / 90 * Math.PI) * 8; // 90-day cycle
      break;
    case 'episodic_instability':
      variance = 8;
      // Episodic events every ~45 days
      drift = (dayOfTimeline % 45 < 7) ? random() * 15 : 0;
      break;
    case 'highly_volatile':
      variance = 15;
      drift = random() * 10;
      break;
    default:
      variance = 5;
      drift = 0;
  }

  const sbpVar = sbp + random() * variance + drift;
  const dbpVar = dbp + random() * variance * 0.6 + drift * 0.6;

  // Ensure physiological bounds
  return {
    sbp: Math.round(Math.max(70, Math.min(220, sbpVar))),
    dbp: Math.round(Math.max(40, Math.min(140, dbpVar))),
  };
}

/**
 * Generate complete BP reading for a timepoint
 */
export function generateBPReading(
  bpPhenotype: BPPhenotype,
  baseline: EthnicityBaseline,
  stabilityProfile: StabilityProfile,
  day: number,
  hour: number,
  position: 'supine' | 'standing' | 'seated',
  previousPosition: 'supine' | 'standing' | 'seated' | null,
  dippingPercent: number,
  seed: number
): { sbp: number; dbp: number } {
  // 1. Get base BP for phenotype
  const { sbp: baseSbp, dbp: baseDbp } = generateBaseBP(bpPhenotype, baseline, seed);

  // 2. Apply circadian modifier
  const circadian = getCircadianModifier(hour, bpPhenotype, dippingPercent);

  // 3. Apply positional change
  const positional = getPositionalChange(position, previousPosition, bpPhenotype, seed + day);

  // 4. Apply stability variance
  const withVariance = applyBPVariance(
    baseSbp + circadian.sbp_mod + positional.sbp_change,
    baseDbp + circadian.dbp_mod + positional.dbp_change,
    stabilityProfile,
    day,
    seed + day + hour
  );

  return withVariance;
}
