/**
 * India-Specific Training Weight Calculator
 * Higher loss weights for India-critical demographic bins
 * Objective: Minimize worst-case bin error
 */

import type { AgeBand, FitzpatrickType, RiskProxy, IndiaDemographics } from '@/types/indiaSyntheticData';

// Weight multipliers for India-critical bins
const AGE_WEIGHTS: Record<AgeBand, number> = {
  '18-30': 1.0,
  '31-45': 1.1,
  '46-60': 1.4, // Higher weight for 46+ (India NCD prevalence)
  '61-75': 1.5,
  '75+': 1.6
};

const FITZPATRICK_WEIGHTS: Record<FitzpatrickType, number> = {
  I: 0.8,
  II: 0.9,
  III: 1.0,
  IV: 1.2,
  V: 1.4, // Higher weight for darker skin tones (historically underrepresented)
  VI: 1.5
};

const RISK_PROXY_WEIGHTS: Record<RiskProxy, number> = {
  vascular_stiffness: 1.3,
  microvascular_impairment: 1.4,
  low_hb_proxy: 1.5, // India-critical (high anemia prevalence)
  frailty_signal_loss: 1.3,
  obesity_motion: 1.2,
  autonomic_imbalance: 1.3
};

// Neuro-risk special weighting
const NEURO_RISK_MULTIPLIER = 1.4;

/**
 * Calculate training weight for a sample
 * Formula: base_weight * age_factor * skin_factor * risk_factor
 */
export function calculateTrainingWeight(
  demographics: IndiaDemographics,
  riskProxies: RiskProxy[]
): number {
  const baseWeight = 1.0;
  
  // Age factor
  const ageFactor = AGE_WEIGHTS[demographics.age_band];
  
  // Skin tone factor
  const skinFactor = FITZPATRICK_WEIGHTS[demographics.skin_proxy];
  
  // Risk proxy factor (max of applicable proxies)
  let riskFactor = 1.0;
  for (const proxy of riskProxies) {
    riskFactor = Math.max(riskFactor, RISK_PROXY_WEIGHTS[proxy]);
  }
  
  // Apply neuro-risk multiplier if applicable proxies present
  const hasNeuroRiskProxies = riskProxies.some(p => 
    ['microvascular_impairment', 'autonomic_imbalance', 'frailty_signal_loss'].includes(p)
  );
  if (hasNeuroRiskProxies) {
    riskFactor *= NEURO_RISK_MULTIPLIER;
  }
  
  // Combine factors with geometric mean to avoid extreme values
  const combinedWeight = baseWeight * 
    Math.pow(ageFactor * skinFactor * riskFactor, 0.5);
  
  // Clamp to reasonable range (0.5 to 3.0)
  return Math.max(0.5, Math.min(3.0, combinedWeight));
}

/**
 * Get weight distribution explanation for UI display
 */
export function getWeightDistributionInfo(): {
  ageWeights: Record<AgeBand, number>;
  skinWeights: Record<FitzpatrickType, number>;
  riskWeights: Record<RiskProxy, number>;
  description: string;
} {
  return {
    ageWeights: AGE_WEIGHTS,
    skinWeights: FITZPATRICK_WEIGHTS,
    riskWeights: RISK_PROXY_WEIGHTS,
    description: `Training weights prioritize India-critical demographics:
• Age 45+: Higher weights (1.4-1.6x) for NCD prevalence
• Fitzpatrick V-VI: Higher weights (1.4-1.5x) for melanin-rich skin
• Low Hb Proxy: Highest risk weight (1.5x) for anemia prevalence
• Neuro-risk proxies: Additional 1.4x multiplier`
  };
}

/**
 * Calculate loss weight for mini-batch
 * Used during training to emphasize underrepresented groups
 */
export function calculateBatchLossWeight(
  samples: { demographics: IndiaDemographics; risk_proxies: RiskProxy[] }[]
): number {
  if (samples.length === 0) return 1.0;
  
  const weights = samples.map(s => calculateTrainingWeight(s.demographics, s.risk_proxies));
  
  // Use harmonic mean to prevent outlier domination
  const harmonicMean = samples.length / weights.reduce((sum, w) => sum + 1 / w, 0);
  
  return harmonicMean;
}

/**
 * Get recommended loss weighting strategy for PyTorch training
 */
export function getTrainingWeightStrategy(): {
  strategy: string;
  parameters: Record<string, number>;
  code_snippet: string;
} {
  return {
    strategy: 'weighted_sample_loss',
    parameters: {
      age_over_45_multiplier: 1.4,
      fitzpatrick_v_vi_multiplier: 1.5,
      low_hb_proxy_multiplier: 1.5,
      neuro_risk_multiplier: 1.4
    },
    code_snippet: `
# PyTorch Training Weight Application
def compute_sample_weights(batch):
    weights = torch.ones(batch['age'].shape[0])
    
    # Age weighting
    weights[batch['age'] > 45] *= 1.4
    weights[batch['age'] > 60] *= 1.1
    
    # Skin tone weighting
    weights[batch['fitzpatrick'] >= 5] *= 1.5
    
    # Risk proxy weighting
    weights[batch['low_hb_proxy']] *= 1.5
    weights[batch['neuro_risk_proxy']] *= 1.4
    
    return weights

# In training loop:
loss = criterion(outputs, targets)
weighted_loss = (loss * sample_weights).mean()
`
  };
}
