/**
 * Forecura Vytalynx - Global Training Weights
 * Country-aware loss weighting for fair ML training
 */

import type {
  CountryCode,
  AllCountryCode,
  AgeBand,
  FitzpatrickType,
  RiskProxy,
  GlobalDemographics,
} from '@/types/globalSyntheticData';
import { COUNTRY_PROXY_WEIGHTS } from './globalCountryProfiles';

// Base country loss multipliers (higher = more weight in training)
const COUNTRY_LOSS_MULTIPLIERS: Record<CountryCode, number> = {
  IN: 1.0,   // Baseline (largest market)
  MY: 1.1,   // Slightly higher due to multiethnic complexity
  SG: 1.15,  // Higher due to aging population, precision required
  TH: 1.05,  // Moderate complexity
  VN: 1.0,   // Baseline
  US: 1.2,   // Highest diversity, regulatory scrutiny
  AE: 1.1,   // Expat diversity
  SA: 1.15,  // High disease burden, precision required
};

// Age-based weight multipliers (consistent across countries)
const AGE_WEIGHT_MULTIPLIERS: Record<AgeBand, number> = {
  '18-30': 0.9,   // Lower weight - generally healthy
  '31-45': 1.0,   // Baseline
  '46-60': 1.1,   // Increased risk age
  '61-75': 1.25,  // High importance - elderly care
  '76+': 1.35,    // Highest importance - frail population
};

// Fitzpatrick skin tone weight multipliers for fairness
const FITZPATRICK_WEIGHT_MULTIPLIERS: Record<FitzpatrickType, number> = {
  'I': 1.1,    // Underrepresented in global datasets
  'II': 1.0,   // Baseline
  'III': 1.0,  // Common
  'IV': 1.0,   // Common
  'V': 1.15,   // Often underrepresented in ML
  'VI': 1.2,   // Most underrepresented - highest boost
};

// Proxy severity weight multipliers
const PROXY_SEVERITY_MULTIPLIERS = {
  mild: 1.0,
  moderate: 1.2,
  severe: 1.5,
};

// Compound condition multipliers (multiple proxies)
const COMPOUND_CONDITION_MULTIPLIERS = [
  1.0,    // 0 proxies
  1.0,    // 1 proxy
  1.15,   // 2 proxies
  1.3,    // 3 proxies
  1.5,    // 4 proxies
  1.7,    // 5+ proxies
];

/**
 * Calculate comprehensive training weight for a sample
 */
export function calculateGlobalTrainingWeight(
  countryCode: CountryCode,
  demographics: GlobalDemographics,
  riskProxies: RiskProxy[]
): number {
  // Base country weight
  let weight = COUNTRY_LOSS_MULTIPLIERS[countryCode];
  
  // Apply age multiplier
  weight *= AGE_WEIGHT_MULTIPLIERS[demographics.ageBand];
  
  // Apply Fitzpatrick multiplier for fairness
  weight *= FITZPATRICK_WEIGHT_MULTIPLIERS[demographics.fitzpatrick];
  
  // Apply proxy severity weights
  for (const proxy of riskProxies) {
    const severityMult = PROXY_SEVERITY_MULTIPLIERS[proxy.severity];
    const proxyWeight = COUNTRY_PROXY_WEIGHTS[countryCode][proxy.type];
    weight *= 1 + (severityMult - 1) * proxyWeight;
  }
  
  // Apply compound condition multiplier
  const compoundIndex = Math.min(riskProxies.length, COMPOUND_CONDITION_MULTIPLIERS.length - 1);
  weight *= COMPOUND_CONDITION_MULTIPLIERS[compoundIndex];
  
  // Normalize to reasonable range (0.5 - 3.0)
  return Math.max(0.5, Math.min(3.0, Math.round(weight * 100) / 100));
}

/**
 * Get country-specific loss multiplier
 */
export function getCountryLossMultiplier(countryCode: CountryCode): number {
  return COUNTRY_LOSS_MULTIPLIERS[countryCode];
}

/**
 * Get weight strategy configuration for PyTorch
 */
export function getCountryWeightStrategy(countryCode: CountryCode): {
  strategy: string;
  parameters: Record<string, number>;
  codeSnippet: string;
} {
  const proxyWeights = COUNTRY_PROXY_WEIGHTS[countryCode];
  
  return {
    strategy: 'country_aware_weighted_sampling',
    parameters: {
      base_multiplier: COUNTRY_LOSS_MULTIPLIERS[countryCode],
      age_weighting: 1.0,
      fitzpatrick_weighting: 1.0,
      proxy_weighting: 1.0,
      ...proxyWeights,
    },
    codeSnippet: `
# PyTorch WeightedRandomSampler for ${countryCode}
import torch
from torch.utils.data import WeightedRandomSampler

def get_${countryCode.toLowerCase()}_sampler(dataset):
    weights = []
    for sample in dataset:
        w = ${COUNTRY_LOSS_MULTIPLIERS[countryCode]}  # Base country weight
        
        # Age adjustment
        age_mult = {
            '18-30': 0.9, '31-45': 1.0, '46-60': 1.1,
            '61-75': 1.25, '76+': 1.35
        }
        w *= age_mult.get(sample['age_band'], 1.0)
        
        # Fitzpatrick fairness
        fitz_mult = {
            'I': 1.1, 'II': 1.0, 'III': 1.0,
            'IV': 1.0, 'V': 1.15, 'VI': 1.2
        }
        w *= fitz_mult.get(sample['fitzpatrick'], 1.0)
        
        # Proxy severity
        for proxy in sample.get('risk_proxies', []):
            sev_mult = {'mild': 1.0, 'moderate': 1.2, 'severe': 1.5}
            proxy_weight = ${JSON.stringify(proxyWeights)}
            w *= 1 + (sev_mult[proxy['severity']] - 1) * proxy_weight.get(proxy['type'], 0)
        
        weights.append(w)
    
    return WeightedRandomSampler(
        weights=torch.tensor(weights),
        num_samples=len(weights),
        replacement=True
    )
`,
  };
}

/**
 * Calculate class weights for imbalanced learning
 */
export function calculateClassWeights(
  samples: { countryCode: AllCountryCode; demographics: GlobalDemographics }[]
): {
  countryWeights: Record<string, number>;
  ageWeights: Record<AgeBand, number>;
  fitzpatrickWeights: Record<FitzpatrickType, number>;
} {
  // Count distributions
  const countryCounts: Record<string, number> = {};
  const ageCounts: Record<AgeBand, number> = { '18-30': 0, '31-45': 0, '46-60': 0, '61-75': 0, '76+': 0 };
  const fitzCounts: Record<FitzpatrickType, number> = { 'I': 0, 'II': 0, 'III': 0, 'IV': 0, 'V': 0, 'VI': 0 };
  
  for (const sample of samples) {
    countryCounts[sample.countryCode] = (countryCounts[sample.countryCode] || 0) + 1;
    ageCounts[sample.demographics.ageBand]++;
    fitzCounts[sample.demographics.fitzpatrick]++;
  }
  
  const total = samples.length;
  const numCountries = Object.keys(countryCounts).length;
  const numAgeBands = 5;
  const numFitzTypes = 6;
  
  // Calculate inverse frequency weights
  const countryWeights: Record<string, number> = {};
  for (const [country, count] of Object.entries(countryCounts)) {
    countryWeights[country] = Math.round((total / (numCountries * count)) * 100) / 100;
  }
  
  const ageWeights: Record<AgeBand, number> = {} as Record<AgeBand, number>;
  for (const [age, count] of Object.entries(ageCounts) as [AgeBand, number][]) {
    ageWeights[age] = count > 0 ? Math.round((total / (numAgeBands * count)) * 100) / 100 : 1.0;
  }
  
  const fitzpatrickWeights: Record<FitzpatrickType, number> = {} as Record<FitzpatrickType, number>;
  for (const [fitz, count] of Object.entries(fitzCounts) as [FitzpatrickType, number][]) {
    fitzpatrickWeights[fitz] = count > 0 ? Math.round((total / (numFitzTypes * count)) * 100) / 100 : 1.0;
  }
  
  return { countryWeights, ageWeights, fitzpatrickWeights };
}

/**
 * Get fairness-aware loss weights for multi-task learning
 */
export function getFairnessLossWeights(countryCode: CountryCode): {
  hr: number;
  spo2: number;
  bp: number;
  rr: number;
  hrv: number;
  stress: number;
} {
  const proxyWeights = COUNTRY_PROXY_WEIGHTS[countryCode];
  
  // Adjust task weights based on country proxy prevalence
  return {
    hr: 1.0 + proxyWeights.autonomic_imbalance * 0.5,
    spo2: 1.0 + proxyWeights.microvascular_impairment * 0.5 + proxyWeights.low_hb_proxy * 0.3,
    bp: 1.0 + proxyWeights.vascular_stiffness * 0.5,
    rr: 1.0 + proxyWeights.obesity_motion * 0.3,
    hrv: 1.0 + proxyWeights.autonomic_imbalance * 0.5 + proxyWeights.frailty_signal_loss * 0.3,
    stress: 1.0 + proxyWeights.autonomic_imbalance * 0.4,
  };
}
