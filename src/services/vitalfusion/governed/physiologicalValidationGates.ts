/**
 * Physiological Validation Gates
 * Hard gates that reject incoherent synthetic individuals
 * 
 * These gates enforce physiological plausibility:
 * - Declining eGFR must correlate with rising creatinine
 * - Severe hypotension allows transient renal deterioration
 * - Diuretics increase electrolyte variability
 * - Poor glycemic control correlates with vascular risk
 * - Statin exposure affects lipid trajectories
 */

import {
  GovernedSyntheticIndividual,
  LongitudinalTimepoint,
  ValidationGateResult,
  PhysiologicalValidationResult,
} from '@/types/governedSyntheticData';

/**
 * Validation gate function type
 */
type ValidationGate = (individual: GovernedSyntheticIndividual) => ValidationGateResult;

/**
 * Gate 1: eGFR-Creatinine Coherence
 * Declining eGFR must correlate with rising creatinine
 */
const validateEgfrCreatinineCoherence: ValidationGate = (individual) => {
  const renalReadings = individual.timeline
    .filter(tp => tp.renal?.egfr !== undefined && tp.renal?.serum_creatinine !== undefined)
    .sort((a, b) => a.day - b.day);

  if (renalReadings.length < 10) {
    return {
      gate_name: 'egfr_creatinine_coherence',
      passed: true,
      message: 'Insufficient renal readings for validation',
      severity: 'info',
    };
  }

  // Calculate trends
  const firstQuarter = renalReadings.slice(0, Math.floor(renalReadings.length / 4));
  const lastQuarter = renalReadings.slice(-Math.floor(renalReadings.length / 4));

  const avgEgfrFirst = firstQuarter.reduce((sum, tp) => sum + (tp.renal?.egfr || 0), 0) / firstQuarter.length;
  const avgEgfrLast = lastQuarter.reduce((sum, tp) => sum + (tp.renal?.egfr || 0), 0) / lastQuarter.length;
  
  const avgCreatFirst = firstQuarter.reduce((sum, tp) => sum + (tp.renal?.serum_creatinine || 0), 0) / firstQuarter.length;
  const avgCreatLast = lastQuarter.reduce((sum, tp) => sum + (tp.renal?.serum_creatinine || 0), 0) / lastQuarter.length;

  const egfrDecline = avgEgfrFirst - avgEgfrLast;
  const creatRise = avgCreatLast - avgCreatFirst;

  // If eGFR declined significantly, creatinine should rise
  if (egfrDecline > 10 && creatRise < 0.1) {
    return {
      gate_name: 'egfr_creatinine_coherence',
      passed: false,
      message: `eGFR declined by ${egfrDecline.toFixed(1)} but creatinine only changed by ${creatRise.toFixed(2)}`,
      severity: 'error',
    };
  }

  // If creatinine rose significantly, eGFR should decline
  if (creatRise > 0.5 && egfrDecline < 5) {
    return {
      gate_name: 'egfr_creatinine_coherence',
      passed: false,
      message: `Creatinine rose by ${creatRise.toFixed(2)} but eGFR only declined by ${egfrDecline.toFixed(1)}`,
      severity: 'error',
    };
  }

  return {
    gate_name: 'egfr_creatinine_coherence',
    passed: true,
    message: 'eGFR and creatinine trends are coherent',
    severity: 'info',
  };
};

/**
 * Gate 2: Hypotension-Renal Coupling
 * Severe hypotension should allow transient renal deterioration
 */
const validateHypotensionRenalCoupling: ValidationGate = (individual) => {
  if (individual.bp_phenotype !== 'chronic_hypotension' && 
      individual.bp_phenotype !== 'orthostatic_hypotension') {
    return {
      gate_name: 'hypotension_renal_coupling',
      passed: true,
      message: 'Not applicable - not hypotensive phenotype',
      severity: 'info',
    };
  }

  const readings = individual.timeline.filter(tp => 
    tp.vitals?.sbp !== undefined && tp.renal?.egfr !== undefined
  );

  if (readings.length < 20) {
    return {
      gate_name: 'hypotension_renal_coupling',
      passed: true,
      message: 'Insufficient readings for validation',
      severity: 'info',
    };
  }

  // Find periods of severe hypotension (SBP < 90)
  const severeHypotensionPeriods = readings.filter(tp => (tp.vitals?.sbp || 120) < 90);
  
  if (severeHypotensionPeriods.length === 0) {
    return {
      gate_name: 'hypotension_renal_coupling',
      passed: true,
      message: 'No severe hypotension periods detected',
      severity: 'info',
    };
  }

  // Check if any renal impact is observed
  const hypotensionDays = new Set(severeHypotensionPeriods.map(tp => tp.day));
  const postHypotensionReadings = readings.filter(tp => {
    for (const day of hypotensionDays) {
      if (tp.day > day && tp.day <= day + 7) return true;
    }
    return false;
  });

  if (postHypotensionReadings.length > 0) {
    const avgEgfrPost = postHypotensionReadings.reduce((sum, tp) => sum + (tp.renal?.egfr || 0), 0) / postHypotensionReadings.length;
    const baselineEgfr = readings[0].renal?.egfr || 90;
    
    // Severe hypotension should cause at least minor renal impact
    if (avgEgfrPost > baselineEgfr * 1.05) {
      return {
        gate_name: 'hypotension_renal_coupling',
        passed: false,
        message: 'eGFR improved after severe hypotension - physiologically implausible',
        severity: 'warning',
      };
    }
  }

  return {
    gate_name: 'hypotension_renal_coupling',
    passed: true,
    message: 'Hypotension-renal coupling is physiologically coherent',
    severity: 'info',
  };
};

/**
 * Gate 3: Diuretic-Electrolyte Coupling
 * Diuretics must increase electrolyte variability
 */
const validateDiureticElectrolyteCoupling: ValidationGate = (individual) => {
  const hasDiuretic = individual.medications.antihypertensives.some(m => m.class === 'diuretic');
  
  if (!hasDiuretic) {
    return {
      gate_name: 'diuretic_electrolyte_coupling',
      passed: true,
      message: 'Not applicable - no diuretic prescribed',
      severity: 'info',
    };
  }

  const electrolyteReadings = individual.timeline.filter(tp => 
    tp.electrolytes?.potassium !== undefined && tp.electrolytes?.sodium !== undefined
  );

  if (electrolyteReadings.length < 10) {
    return {
      gate_name: 'diuretic_electrolyte_coupling',
      passed: true,
      message: 'Insufficient electrolyte readings',
      severity: 'info',
    };
  }

  // Calculate electrolyte variability
  const potassiumValues = electrolyteReadings.map(tp => tp.electrolytes?.potassium || 4.0);
  const sodiumValues = electrolyteReadings.map(tp => tp.electrolytes?.sodium || 140);

  const potassiumStd = calculateStandardDeviation(potassiumValues);
  const sodiumStd = calculateStandardDeviation(sodiumValues);

  // On diuretics, we expect potassium std > 0.3 and sodium std > 2
  if (potassiumStd < 0.2 && sodiumStd < 1.5) {
    return {
      gate_name: 'diuretic_electrolyte_coupling',
      passed: false,
      message: `Electrolyte variability too low for diuretic use: K+ std=${potassiumStd.toFixed(2)}, Na+ std=${sodiumStd.toFixed(1)}`,
      severity: 'warning',
    };
  }

  // Check for expected potassium trend (should trend lower on thiazides)
  const avgPotassiumFirst = potassiumValues.slice(0, 5).reduce((a, b) => a + b, 0) / 5;
  const avgPotassiumLast = potassiumValues.slice(-5).reduce((a, b) => a + b, 0) / 5;

  if (avgPotassiumLast > avgPotassiumFirst + 0.3) {
    return {
      gate_name: 'diuretic_electrolyte_coupling',
      passed: false,
      message: 'Potassium increased on diuretic therapy - physiologically implausible',
      severity: 'error',
    };
  }

  return {
    gate_name: 'diuretic_electrolyte_coupling',
    passed: true,
    message: 'Diuretic-electrolyte coupling is coherent',
    severity: 'info',
  };
};

/**
 * Gate 4: Glycemic-Vascular Coupling
 * Poor glycemic control must correlate with increased vascular risk signals
 */
const validateGlycemicVascularCoupling: ValidationGate = (individual) => {
  const metabolicReadings = individual.timeline.filter(tp => 
    tp.metabolic?.hba1c !== undefined
  );

  if (metabolicReadings.length < 5) {
    return {
      gate_name: 'glycemic_vascular_coupling',
      passed: true,
      message: 'Insufficient metabolic readings',
      severity: 'info',
    };
  }

  const avgHba1c = metabolicReadings.reduce((sum, tp) => sum + (tp.metabolic?.hba1c || 5.5), 0) / metabolicReadings.length;

  // Only validate for poorly controlled diabetes (HbA1c > 8%)
  if (avgHba1c <= 8.0) {
    return {
      gate_name: 'glycemic_vascular_coupling',
      passed: true,
      message: 'Glycemic control adequate - vascular coupling not strictly required',
      severity: 'info',
    };
  }

  // Poor glycemic control should show in renal markers over time
  const renalReadings = individual.timeline.filter(tp => tp.renal?.egfr !== undefined);
  
  if (renalReadings.length >= 10) {
    const firstEgfr = renalReadings.slice(0, 3).reduce((sum, tp) => sum + (tp.renal?.egfr || 90), 0) / 3;
    const lastEgfr = renalReadings.slice(-3).reduce((sum, tp) => sum + (tp.renal?.egfr || 90), 0) / 3;

    // With HbA1c > 8%, expect some eGFR decline over 2 years
    if (lastEgfr > firstEgfr + 5) {
      return {
        gate_name: 'glycemic_vascular_coupling',
        passed: false,
        message: `eGFR improved despite poor glycemic control (HbA1c ${avgHba1c.toFixed(1)}%)`,
        severity: 'warning',
      };
    }
  }

  return {
    gate_name: 'glycemic_vascular_coupling',
    passed: true,
    message: 'Glycemic-vascular coupling is coherent',
    severity: 'info',
  };
};

/**
 * Gate 5: Statin-Lipid Coupling
 * Statin exposure must affect lipid trajectories realistically
 */
const validateStatinLipidCoupling: ValidationGate = (individual) => {
  const hasStatin = individual.medications.lipid_lowering.some(m => m.class === 'statin');
  
  if (!hasStatin) {
    return {
      gate_name: 'statin_lipid_coupling',
      passed: true,
      message: 'Not applicable - no statin prescribed',
      severity: 'info',
    };
  }

  const lipidReadings = individual.timeline.filter(tp => 
    tp.lipids?.ldl !== undefined
  );

  if (lipidReadings.length < 5) {
    return {
      gate_name: 'statin_lipid_coupling',
      passed: true,
      message: 'Insufficient lipid readings',
      severity: 'info',
    };
  }

  const ldlValues = lipidReadings.map(tp => tp.lipids?.ldl || 100);
  
  // Get statin start day
  const statinMed = individual.medications.lipid_lowering.find(m => m.class === 'statin');
  const statinStartDay = statinMed?.started_day || 0;

  // Compare LDL before and after statin (after 60 days for effect)
  const preStatinReadings = lipidReadings.filter(tp => tp.day < statinStartDay);
  const postStatinReadings = lipidReadings.filter(tp => tp.day >= statinStartDay + 60);

  if (preStatinReadings.length >= 2 && postStatinReadings.length >= 2) {
    const avgLdlPre = preStatinReadings.reduce((sum, tp) => sum + (tp.lipids?.ldl || 100), 0) / preStatinReadings.length;
    const avgLdlPost = postStatinReadings.reduce((sum, tp) => sum + (tp.lipids?.ldl || 100), 0) / postStatinReadings.length;

    // Statins should reduce LDL by at least 20%
    const ldlReduction = (avgLdlPre - avgLdlPost) / avgLdlPre;
    
    if (ldlReduction < 0.15) {
      return {
        gate_name: 'statin_lipid_coupling',
        passed: false,
        message: `LDL reduction only ${(ldlReduction * 100).toFixed(1)}% on statin therapy`,
        severity: 'warning',
      };
    }

    if (avgLdlPost > avgLdlPre) {
      return {
        gate_name: 'statin_lipid_coupling',
        passed: false,
        message: 'LDL increased on statin therapy - physiologically implausible',
        severity: 'error',
      };
    }
  }

  return {
    gate_name: 'statin_lipid_coupling',
    passed: true,
    message: 'Statin-lipid coupling is coherent',
    severity: 'info',
  };
};

/**
 * Gate 6: Blood Pressure Bounds
 * Ensure BP values are within physiological limits
 */
const validateBloodPressureBounds: ValidationGate = (individual) => {
  const bpReadings = individual.timeline.filter(tp => 
    tp.vitals?.sbp !== undefined && tp.vitals?.dbp !== undefined
  );

  for (const tp of bpReadings) {
    const sbp = tp.vitals?.sbp || 120;
    const dbp = tp.vitals?.dbp || 80;

    // Absolute bounds
    if (sbp < 60 || sbp > 250) {
      return {
        gate_name: 'blood_pressure_bounds',
        passed: false,
        message: `SBP ${sbp} out of physiological bounds (60-250)`,
        severity: 'error',
      };
    }

    if (dbp < 30 || dbp > 150) {
      return {
        gate_name: 'blood_pressure_bounds',
        passed: false,
        message: `DBP ${dbp} out of physiological bounds (30-150)`,
        severity: 'error',
      };
    }

    // Pulse pressure must be positive and reasonable
    const pulsePressure = sbp - dbp;
    if (pulsePressure < 15 || pulsePressure > 100) {
      return {
        gate_name: 'blood_pressure_bounds',
        passed: false,
        message: `Pulse pressure ${pulsePressure} out of physiological bounds (15-100)`,
        severity: 'error',
      };
    }
  }

  return {
    gate_name: 'blood_pressure_bounds',
    passed: true,
    message: 'All BP readings within physiological bounds',
    severity: 'info',
  };
};

/**
 * Gate 7: Heart Rate Coherence
 * Heart rate should be coherent with BP phenotype and medications
 */
const validateHeartRateCoherence: ValidationGate = (individual) => {
  const hrReadings = individual.timeline.filter(tp => tp.vitals?.heart_rate !== undefined);

  if (hrReadings.length < 10) {
    return {
      gate_name: 'heart_rate_coherence',
      passed: true,
      message: 'Insufficient HR readings',
      severity: 'info',
    };
  }

  const hrValues = hrReadings.map(tp => tp.vitals?.heart_rate || 70);
  const avgHr = hrValues.reduce((a, b) => a + b, 0) / hrValues.length;

  // Check beta blocker effect
  const hasBetaBlocker = individual.medications.antihypertensives.some(m => m.class === 'beta_blocker');
  
  if (hasBetaBlocker && avgHr > 80) {
    return {
      gate_name: 'heart_rate_coherence',
      passed: false,
      message: `Average HR ${avgHr.toFixed(0)} too high for beta blocker therapy`,
      severity: 'warning',
    };
  }

  // Absolute bounds
  if (avgHr < 40 || avgHr > 120) {
    return {
      gate_name: 'heart_rate_coherence',
      passed: false,
      message: `Average HR ${avgHr.toFixed(0)} out of expected range`,
      severity: 'error',
    };
  }

  return {
    gate_name: 'heart_rate_coherence',
    passed: true,
    message: 'Heart rate is coherent with clinical profile',
    severity: 'info',
  };
};

/**
 * Helper: Calculate standard deviation
 */
function calculateStandardDeviation(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
  const variance = squaredDiffs.reduce((a, b) => a + b, 0) / (n - 1);
  
  return Math.sqrt(variance);
}

/**
 * Gate 8: HbA1c-Glucose Trend Coherence
 * HbA1c changes must reflect multi-month glucose trends
 */
const validateHba1cGlucoseTrendCoherence: ValidationGate = (individual) => {
  const metabolicReadings = individual.timeline.filter(tp => 
    tp.metabolic?.hba1c !== undefined && tp.metabolic?.fasting_glucose !== undefined
  );

  if (metabolicReadings.length < 8) {
    return {
      gate_name: 'hba1c_glucose_coherence',
      passed: true,
      message: 'Insufficient metabolic readings for HbA1c validation',
      severity: 'info',
    };
  }

  // Get HbA1c trajectory
  const firstHalf = metabolicReadings.slice(0, Math.floor(metabolicReadings.length / 2));
  const secondHalf = metabolicReadings.slice(-Math.floor(metabolicReadings.length / 2));

  const avgHba1cFirst = firstHalf.reduce((sum, tp) => sum + (tp.metabolic?.hba1c || 5.5), 0) / firstHalf.length;
  const avgHba1cSecond = secondHalf.reduce((sum, tp) => sum + (tp.metabolic?.hba1c || 5.5), 0) / secondHalf.length;
  
  const avgGlucoseFirst = firstHalf.reduce((sum, tp) => sum + (tp.metabolic?.fasting_glucose || 100), 0) / firstHalf.length;
  const avgGlucoseSecond = secondHalf.reduce((sum, tp) => sum + (tp.metabolic?.fasting_glucose || 100), 0) / secondHalf.length;

  const hba1cChange = avgHba1cSecond - avgHba1cFirst;
  const glucoseChange = avgGlucoseSecond - avgGlucoseFirst;

  // HbA1c and glucose should move in same direction
  if ((hba1cChange > 0.5 && glucoseChange < -10) || (hba1cChange < -0.5 && glucoseChange > 10)) {
    return {
      gate_name: 'hba1c_glucose_coherence',
      passed: false,
      message: `HbA1c changed by ${hba1cChange.toFixed(1)}% while glucose changed by ${glucoseChange.toFixed(0)} mg/dL - incoherent`,
      severity: 'error',
    };
  }

  return {
    gate_name: 'hba1c_glucose_coherence',
    passed: true,
    message: 'HbA1c and glucose trends are coherent',
    severity: 'info',
  };
};

/**
 * Gate 9: Insulin-Hypoglycemia Coupling
 * Insulin therapy must reduce glucose but increase hypoglycemia risk signals
 */
const validateInsulinHypoglycemiaCoupling: ValidationGate = (individual) => {
  const hasInsulin = individual.medications.glucose_lowering.some(m => m.class === 'insulin');
  
  if (!hasInsulin) {
    return {
      gate_name: 'insulin_hypoglycemia_coupling',
      passed: true,
      message: 'Not applicable - no insulin prescribed',
      severity: 'info',
    };
  }

  const insulinMed = individual.medications.glucose_lowering.find(m => m.class === 'insulin');
  const insulinStartDay = insulinMed?.started_day || 0;

  const metabolicReadings = individual.timeline.filter(tp => 
    tp.metabolic?.fasting_glucose !== undefined
  );

  if (metabolicReadings.length < 10) {
    return {
      gate_name: 'insulin_hypoglycemia_coupling',
      passed: true,
      message: 'Insufficient metabolic readings',
      severity: 'info',
    };
  }

  // Check glucose readings after insulin start
  const postInsulinReadings = metabolicReadings.filter(tp => tp.day >= insulinStartDay + 14);
  
  if (postInsulinReadings.length >= 5) {
    const glucoseValues = postInsulinReadings.map(tp => tp.metabolic?.fasting_glucose || 100);
    const minGlucose = Math.min(...glucoseValues);
    const avgGlucose = glucoseValues.reduce((a, b) => a + b, 0) / glucoseValues.length;

    // Insulin should lower glucose but some readings should dip low (hypoglycemia signal)
    if (avgGlucose > 200) {
      return {
        gate_name: 'insulin_hypoglycemia_coupling',
        passed: false,
        message: `Average glucose ${avgGlucose.toFixed(0)} mg/dL too high on insulin therapy`,
        severity: 'warning',
      };
    }

    // At least some hypoglycemia signals expected on insulin
    if (minGlucose > 80 && avgGlucose < 120) {
      return {
        gate_name: 'insulin_hypoglycemia_coupling',
        passed: false,
        message: 'No hypoglycemia signals despite effective insulin therapy - implausible',
        severity: 'warning',
      };
    }
  }

  return {
    gate_name: 'insulin_hypoglycemia_coupling',
    passed: true,
    message: 'Insulin-hypoglycemia coupling is coherent',
    severity: 'info',
  };
};

/**
 * Gate 10: Statin-LDL Temporal Coherence
 * Statins must reduce LDL over time, not acutely
 */
const validateStatinTemporalCoherence: ValidationGate = (individual) => {
  const hasStatin = individual.medications.lipid_lowering.some(m => m.class === 'statin');
  
  if (!hasStatin) {
    return {
      gate_name: 'statin_temporal_coherence',
      passed: true,
      message: 'Not applicable - no statin prescribed',
      severity: 'info',
    };
  }

  const statinMed = individual.medications.lipid_lowering.find(m => m.class === 'statin');
  const statinStartDay = statinMed?.started_day || 0;

  const lipidReadings = individual.timeline.filter(tp => 
    tp.lipids?.ldl !== undefined
  ).sort((a, b) => a.day - b.day);

  if (lipidReadings.length < 4) {
    return {
      gate_name: 'statin_temporal_coherence',
      passed: true,
      message: 'Insufficient lipid readings',
      severity: 'info',
    };
  }

  // Check for acute drop (within 14 days of statin start)
  const acuteReadings = lipidReadings.filter(tp => 
    tp.day >= statinStartDay && tp.day <= statinStartDay + 14
  );
  const preStatinReadings = lipidReadings.filter(tp => tp.day < statinStartDay);

  if (acuteReadings.length >= 2 && preStatinReadings.length >= 2) {
    const avgLdlPre = preStatinReadings.slice(-2).reduce((sum, tp) => sum + (tp.lipids?.ldl || 100), 0) / 2;
    const avgLdlAcute = acuteReadings.reduce((sum, tp) => sum + (tp.lipids?.ldl || 100), 0) / acuteReadings.length;

    const acuteReduction = (avgLdlPre - avgLdlAcute) / avgLdlPre;
    
    // Acute reduction > 25% is implausible - statins take 4-6 weeks
    if (acuteReduction > 0.25) {
      return {
        gate_name: 'statin_temporal_coherence',
        passed: false,
        message: `LDL dropped ${(acuteReduction * 100).toFixed(0)}% within 2 weeks of statin start - implausibly fast`,
        severity: 'error',
      };
    }
  }

  return {
    gate_name: 'statin_temporal_coherence',
    passed: true,
    message: 'Statin temporal effect is coherent',
    severity: 'info',
  };
};

/**
 * Gate 11: Metabolic Syndrome Component Coherence
 * If metabolic syndrome is present, multiple components must be abnormal
 */
const validateMetabolicSyndromeCoherence: ValidationGate = (individual) => {
  // Check if metabolic features suggest metabolic syndrome
  const metabolicReadings = individual.timeline.filter(tp => 
    tp.metabolic?.insulin_resistance_proxy !== undefined
  );
  
  const lipidReadings = individual.timeline.filter(tp => 
    tp.lipids?.triglycerides !== undefined && tp.lipids?.hdl !== undefined
  );

  if (metabolicReadings.length < 5 || lipidReadings.length < 3) {
    return {
      gate_name: 'metabolic_syndrome_coherence',
      passed: true,
      message: 'Insufficient readings for metabolic syndrome validation',
      severity: 'info',
    };
  }

  const avgIR = metabolicReadings.reduce((sum, tp) => sum + (tp.metabolic?.insulin_resistance_proxy || 0), 0) / metabolicReadings.length;
  const avgTG = lipidReadings.reduce((sum, tp) => sum + (tp.lipids?.triglycerides || 150), 0) / lipidReadings.length;
  const avgHDL = lipidReadings.reduce((sum, tp) => sum + (tp.lipids?.hdl || 50), 0) / lipidReadings.length;

  // If high insulin resistance, expect dyslipidemia
  if (avgIR > 0.75) {
    const hasDyslipidemia = avgTG > 150 || avgHDL < 45;
    if (!hasDyslipidemia) {
      return {
        gate_name: 'metabolic_syndrome_coherence',
        passed: false,
        message: `High insulin resistance (${avgIR.toFixed(2)}) without dyslipidemia - incoherent`,
        severity: 'warning',
      };
    }
  }

  // If high TG and low HDL, expect some insulin resistance
  if (avgTG > 200 && avgHDL < 40 && avgIR < 0.4) {
    return {
      gate_name: 'metabolic_syndrome_coherence',
      passed: false,
      message: 'Severe dyslipidemia without insulin resistance - metabolically incoherent',
      severity: 'warning',
    };
  }

  return {
    gate_name: 'metabolic_syndrome_coherence',
    passed: true,
    message: 'Metabolic syndrome components are coherent',
    severity: 'info',
  };
};

/**
 * All validation gates
 */
const VALIDATION_GATES: ValidationGate[] = [
  validateEgfrCreatinineCoherence,
  validateHypotensionRenalCoupling,
  validateDiureticElectrolyteCoupling,
  validateGlycemicVascularCoupling,
  validateStatinLipidCoupling,
  validateBloodPressureBounds,
  validateHeartRateCoherence,
  // New metabolic gates
  validateHba1cGlucoseTrendCoherence,
  validateInsulinHypoglycemiaCoupling,
  validateStatinTemporalCoherence,
  validateMetabolicSyndromeCoherence,
];

/**
 * Run all validation gates on an individual
 */
export function validateIndividual(
  individual: GovernedSyntheticIndividual,
  maxRegenerationAttempts: number = 3
): PhysiologicalValidationResult {
  const results: ValidationGateResult[] = [];
  let hasErrors = false;

  for (const gate of VALIDATION_GATES) {
    const result = gate(individual);
    results.push(result);
    
    if (!result.passed && result.severity === 'error') {
      hasErrors = true;
    }
  }

  // Calculate coherence score (0-100)
  const passedGates = results.filter(r => r.passed).length;
  const coherenceScore = (passedGates / results.length) * 100;

  return {
    overall_passed: !hasErrors,
    gates: results,
    coherence_score: coherenceScore,
    regeneration_attempts: 0,
    validated_at: new Date().toISOString(),
  };
}

/**
 * Get gate names that failed
 */
export function getFailedGates(result: PhysiologicalValidationResult): string[] {
  return result.gates
    .filter(g => !g.passed)
    .map(g => g.gate_name);
}
