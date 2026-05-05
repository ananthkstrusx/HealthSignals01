/**
 * SpectraSense 2.0 - Risk Stratification Engine
 * 
 * Computes LOW/MODERATE/HIGH risk bands from rPPG signals when no lab baseline exists.
 * This is used for Tier 3 (signal-only) output - NO numeric values exposed.
 */

import { RiskBand } from './pefRegistry';
import { secureLog } from '@/utils/secureLogger';

// ============================================================================
// RISK STRATIFICATION THRESHOLDS
// ============================================================================

/**
 * rPPG signal thresholds for risk stratification
 */
interface RPPGSignals {
  perfusionIndex: number;       // 0-1+, normal ~0.5-1.0
  hr: number;                    // bpm
  hrv: { rmssd: number; lfHf: number };
  hydrationIndex: number;        // 0-100
  spo2: number;                  // 0-100
  spo2Variability: number;       // 0-1
  sqiGlobal: number;             // 0-1
}

/**
 * Risk stratification result
 */
export interface RiskStratificationResult {
  riskBand: 'low' | 'moderate' | 'high';
  confidence: number;
  signalIndicators: string[];
  assessedAt: string;
}

// ============================================================================
// RISK STRATIFICATION FUNCTIONS
// ============================================================================

/**
 * Compute risk band for sodium based on hydration and perfusion signals
 */
export function stratifySodiumRisk(signals: RPPGSignals): RiskStratificationResult {
  const indicators: string[] = [];
  let riskScore = 0; // 0 = low, 1 = moderate, 2 = high
  
  // Hydration is key indicator for sodium
  if (signals.hydrationIndex < 60) {
    riskScore += 2;
    indicators.push('Low hydration');
  } else if (signals.hydrationIndex < 70) {
    riskScore += 1;
    indicators.push('Mild dehydration signs');
  }
  
  // Poor perfusion suggests electrolyte imbalance
  if (signals.perfusionIndex < 0.4) {
    riskScore += 1;
    indicators.push('Reduced perfusion');
  }
  
  // Elevated HR can indicate dehydration
  if (signals.hr > 100) {
    riskScore += 1;
    indicators.push('Elevated heart rate');
  }
  
  const riskBand = riskScore >= 3 ? 'high' : riskScore >= 1 ? 'moderate' : 'low';
  
  secureLog.log(`🧂 Sodium risk stratification: ${riskBand}`, { riskScore, indicators });
  
  return {
    riskBand,
    confidence: Math.min(0.75, signals.sqiGlobal * 0.9),
    signalIndicators: indicators,
    assessedAt: new Date().toISOString(),
  };
}

/**
 * Compute risk band for potassium based on HRV and rhythm signals
 */
export function stratifyPotassiumRisk(signals: RPPGSignals): RiskStratificationResult {
  const indicators: string[] = [];
  let riskScore = 0;
  
  // Low HRV is key indicator for K+ issues
  if (signals.hrv.rmssd < 20) {
    riskScore += 2;
    indicators.push('Very low HRV');
  } else if (signals.hrv.rmssd < 35) {
    riskScore += 1;
    indicators.push('Reduced HRV');
  }
  
  // High LF/HF suggests autonomic stress
  if (signals.hrv.lfHf > 3.0) {
    riskScore += 1;
    indicators.push('Autonomic imbalance');
  }
  
  // Irregular rhythm patterns (via HRV variability)
  if (signals.hrv.rmssd < 25 && signals.hrv.lfHf > 2.5) {
    riskScore += 1;
    indicators.push('Potential rhythm instability');
  }
  
  const riskBand = riskScore >= 3 ? 'high' : riskScore >= 1 ? 'moderate' : 'low';
  
  secureLog.log(`🍌 Potassium risk stratification: ${riskBand}`, { riskScore, indicators });
  
  return {
    riskBand,
    confidence: Math.min(0.70, signals.sqiGlobal * 0.85),
    signalIndicators: indicators,
    assessedAt: new Date().toISOString(),
  };
}

/**
 * Compute risk band for glucose based on metabolic stress signals
 */
export function stratifyGlucoseRisk(signals: RPPGSignals): RiskStratificationResult {
  const indicators: string[] = [];
  let riskScore = 0;
  
  // Low HRV suggests metabolic stress
  if (signals.hrv.rmssd < 25) {
    riskScore += 1;
    indicators.push('Low parasympathetic tone');
  }
  
  // High LF/HF indicates sympathetic activation (stress response)
  if (signals.hrv.lfHf > 2.5) {
    riskScore += 1;
    indicators.push('Elevated stress markers');
  }
  
  // Elevated HR with low HRV
  if (signals.hr > 85 && signals.hrv.rmssd < 35) {
    riskScore += 1;
    indicators.push('Metabolic stress pattern');
  }
  
  // Poor perfusion
  if (signals.perfusionIndex < 0.5) {
    riskScore += 1;
    indicators.push('Reduced tissue perfusion');
  }
  
  const riskBand = riskScore >= 3 ? 'high' : riskScore >= 1 ? 'moderate' : 'low';
  
  secureLog.log(`🍬 Glucose risk stratification: ${riskBand}`, { riskScore, indicators });
  
  return {
    riskBand,
    confidence: Math.min(0.65, signals.sqiGlobal * 0.80),
    signalIndicators: indicators,
    assessedAt: new Date().toISOString(),
  };
}

/**
 * Compute risk band for HbA1c based on long-term metabolic signals
 */
export function stratifyHbA1cRisk(signals: RPPGSignals): RiskStratificationResult {
  const indicators: string[] = [];
  let riskScore = 0;
  
  // Chronic low HRV suggests long-term autonomic dysfunction
  if (signals.hrv.rmssd < 30) {
    riskScore += 1;
    indicators.push('Reduced autonomic function');
  }
  
  // Poor perfusion patterns
  if (signals.perfusionIndex < 0.5) {
    riskScore += 1;
    indicators.push('Perfusion abnormality');
  }
  
  // Combined stress indicators
  if (signals.hrv.lfHf > 2.0 && signals.hr > 80) {
    riskScore += 1;
    indicators.push('Sustained metabolic stress');
  }
  
  const riskBand = riskScore >= 2 ? 'high' : riskScore >= 1 ? 'moderate' : 'low';
  
  secureLog.log(`📊 HbA1c risk stratification: ${riskBand}`, { riskScore, indicators });
  
  return {
    riskBand,
    confidence: Math.min(0.60, signals.sqiGlobal * 0.75),
    signalIndicators: indicators,
    assessedAt: new Date().toISOString(),
  };
}

/**
 * Compute risk band for creatinine/renal based on perfusion signals
 */
export function stratifyCreatinineRisk(signals: RPPGSignals): RiskStratificationResult {
  const indicators: string[] = [];
  let riskScore = 0;
  
  // Poor perfusion suggests reduced renal perfusion
  if (signals.perfusionIndex < 0.4) {
    riskScore += 2;
    indicators.push('Poor tissue perfusion');
  } else if (signals.perfusionIndex < 0.6) {
    riskScore += 1;
    indicators.push('Borderline perfusion');
  }
  
  // Dehydration impacts renal function
  if (signals.hydrationIndex < 65) {
    riskScore += 1;
    indicators.push('Dehydration markers');
  }
  
  // SpO2 variability suggests tissue oxygenation issues
  if (signals.spo2Variability > 0.02) {
    riskScore += 1;
    indicators.push('Oxygenation variability');
  }
  
  const riskBand = riskScore >= 3 ? 'high' : riskScore >= 1 ? 'moderate' : 'low';
  
  secureLog.log(`🫘 Creatinine risk stratification: ${riskBand}`, { riskScore, indicators });
  
  return {
    riskBand,
    confidence: Math.min(0.65, signals.sqiGlobal * 0.80),
    signalIndicators: indicators,
    assessedAt: new Date().toISOString(),
  };
}

/**
 * Compute risk band for hemoglobin based on perfusion and SpO2 signals
 */
export function stratifyHemoglobinRisk(signals: RPPGSignals): RiskStratificationResult {
  const indicators: string[] = [];
  let riskScore = 0;
  
  // Low SpO2 can indicate anemia
  if (signals.spo2 < 95) {
    riskScore += 1;
    indicators.push('Lower oxygen saturation');
  }
  
  // Poor perfusion
  if (signals.perfusionIndex < 0.5) {
    riskScore += 1;
    indicators.push('Reduced perfusion');
  }
  
  // Elevated HR (compensatory in anemia)
  if (signals.hr > 90) {
    riskScore += 1;
    indicators.push('Elevated heart rate');
  }
  
  const riskBand = riskScore >= 2 ? 'high' : riskScore >= 1 ? 'moderate' : 'low';
  
  secureLog.log(`🩸 Hemoglobin risk stratification: ${riskBand}`, { riskScore, indicators });
  
  return {
    riskBand,
    confidence: Math.min(0.65, signals.sqiGlobal * 0.80),
    signalIndicators: indicators,
    assessedAt: new Date().toISOString(),
  };
}

/**
 * Compute risk band for cholesterol based on available signals
 */
export function stratifyCholesterolRisk(signals: RPPGSignals): RiskStratificationResult {
  const indicators: string[] = [];
  let riskScore = 0;
  
  // Limited direct signals for cholesterol - use perfusion patterns
  if (signals.perfusionIndex < 0.5) {
    riskScore += 1;
    indicators.push('Vascular perfusion pattern');
  }
  
  // Elevated HR with low HRV suggests cardiovascular stress
  if (signals.hr > 80 && signals.hrv.rmssd < 35) {
    riskScore += 1;
    indicators.push('Cardiovascular stress markers');
  }
  
  const riskBand = riskScore >= 2 ? 'high' : riskScore >= 1 ? 'moderate' : 'low';
  
  secureLog.log(`🧈 Cholesterol risk stratification: ${riskBand}`, { riskScore, indicators });
  
  return {
    riskBand,
    confidence: Math.min(0.55, signals.sqiGlobal * 0.70), // Lower confidence for indirect estimation
    signalIndicators: indicators,
    assessedAt: new Date().toISOString(),
  };
}

/**
 * Generic risk stratification for any parameter
 */
export function stratifyParameterRisk(
  parameter: string,
  signals: RPPGSignals
): RiskStratificationResult {
  const paramKey = parameter.toLowerCase();
  
  switch (paramKey) {
    case 'sodium':
      return stratifySodiumRisk(signals);
    case 'potassium':
      return stratifyPotassiumRisk(signals);
    case 'glucose':
    case 'bloodglucose':
      return stratifyGlucoseRisk(signals);
    case 'hba1c':
      return stratifyHbA1cRisk(signals);
    case 'creatinine':
      return stratifyCreatinineRisk(signals);
    case 'hemoglobin':
      return stratifyHemoglobinRisk(signals);
    case 'cholesterol':
    case 'totalcholesterol':
      return stratifyCholesterolRisk(signals);
    default:
      // Default moderate risk with low confidence
      return {
        riskBand: 'moderate',
        confidence: 0.50,
        signalIndicators: ['Insufficient specific markers'],
        assessedAt: new Date().toISOString(),
      };
  }
}
