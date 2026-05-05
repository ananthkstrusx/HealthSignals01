/**
 * VitalFusion Layered Correction Module
 * Main entry point for 4-layer correction system
 */

export * from './types';
export * from './deltaMapping';
export * from './residualCorrection';
export * from './confidenceScoring';
export * from './auditTrail';

import { 
  BiomarkerValues, 
  LayeredCorrectionResult,
  LayeredCorrectionConfig,
  CorrectionWeights
} from './types';
import { computeDeltas, getDeltasForUser, storeDeltasForUser } from './deltaMapping';
import { 
  applyCorrection, 
  getWeightsForUser, 
  adjustWeightByConfidence,
  DEFAULT_CORRECTION_WEIGHTS 
} from './residualCorrection';
import { 
  flagBiomarkers, 
  assessAllConfidence,
  computeConfidenceScore,
  assessConfidenceLevel 
} from './confidenceScoring';
import { 
  createBatchAuditLogs, 
  storeBatchAuditLogs,
  getAuditLogs 
} from './auditTrail';

/**
 * Default configuration
 */
export const DEFAULT_LAYERED_CORRECTION_CONFIG: LayeredCorrectionConfig = {
  enableDeltaMapping: true,
  enableResidualCorrection: true,
  enableConfidenceScoring: true,
  enableAuditTrail: true,
  defaultWeights: DEFAULT_CORRECTION_WEIGHTS,
  thresholds: {} as any, // Will use defaults from confidenceScoring
  version: '1.0.0'
};

/**
 * Main function: Apply full 4-layer correction pipeline
 */
export function applyLayeredCorrection(
  userId: string,
  rppgValues: BiomarkerValues,
  labValues?: BiomarkerValues,
  vpq: number = 0.7,
  lqi: number = 0.8,
  config: Partial<LayeredCorrectionConfig> = {}
): {
  corrected: BiomarkerValues;
  results: LayeredCorrectionResult[];
} {
  const fullConfig = { ...DEFAULT_LAYERED_CORRECTION_CONFIG, ...config };
  
  // Layer 1: Delta Mapping
  let deltas = config.enableDeltaMapping !== false 
    ? (labValues ? computeDeltas(rppgValues, labValues) : getDeltasForUser(userId))
    : {};
  
  // If lab values provided, update stored deltas
  if (labValues && config.enableDeltaMapping !== false) {
    for (const biomarker in labValues) {
      if (deltas[biomarker] !== undefined) {
        storeDeltasForUser(userId, biomarker, deltas[biomarker]);
      }
    }
  }
  
  // Layer 2: Residual Correction
  const weights = getWeightsForUser(userId);
  const corrected = config.enableResidualCorrection !== false
    ? applyCorrection(rppgValues, deltas, weights)
    : { ...rppgValues };
  
  // Layer 3: Confidence Scoring & Flagging
  const flags = config.enableConfidenceScoring !== false
    ? flagBiomarkers(corrected)
    : {};
  
  const confidenceMetrics = config.enableConfidenceScoring !== false
    ? assessAllConfidence(rppgValues, corrected, deltas, vpq, lqi)
    : {};
  
  // Layer 4: Audit Trail
  if (config.enableAuditTrail !== false) {
    const confidenceScores: { [key: string]: number } = {};
    for (const biomarker in confidenceMetrics) {
      confidenceScores[biomarker] = confidenceMetrics[biomarker].score;
    }
    
    const auditLogs = createBatchAuditLogs(
      userId,
      rppgValues,
      corrected,
      deltas,
      weights,
      flags,
      confidenceScores,
      labValues
    );
    
    storeBatchAuditLogs(auditLogs);
  }
  
  // Build results array
  const results: LayeredCorrectionResult[] = [];
  for (const biomarker in corrected) {
    const original = rppgValues[biomarker];
    const correctedValue = corrected[biomarker];
    const delta = deltas[biomarker] || 0;
    const weight = weights[biomarker] || 1.0;
    const flag = flags[biomarker] || 'GREEN';
    const confidence = confidenceMetrics[biomarker] || { score: 0.5, level: 'medium' as const };
    
    if (original !== undefined && correctedValue !== undefined) {
      const auditLog = {
        timestamp: new Date().toISOString(),
        userId,
        biomarker,
        rppgValue: original,
        labValue: labValues?.[biomarker],
        delta,
        weight,
        correctedValue,
        flag,
        confidence: confidence.score,
        source: labValues?.[biomarker] ? 'lab' as const : 'calibrated' as const,
        correctionLogic: `rPPG=${original.toFixed(2)} + (${weight} × ${delta.toFixed(2)}) = ${correctedValue.toFixed(2)}`,
        version: fullConfig.version
      };
      
      results.push({
        biomarker,
        original,
        corrected: correctedValue,
        delta,
        weight,
        flag,
        confidence: {
          score: confidence.score,
          level: confidence.level
        },
        auditLog
      });
    }
  }
  
  return {
    corrected,
    results
  };
}

/**
 * Process lab upload and update correction parameters
 */
export function processLabUploadWithLayeredCorrection(
  userId: string,
  rppgValues: BiomarkerValues,
  labValues: BiomarkerValues
): void {
  // Apply full correction with lab anchoring
  applyLayeredCorrection(userId, rppgValues, labValues);
  
  console.log(`[LayeredCorrection] Lab values uploaded for user ${userId}:`, {
    rppg: rppgValues,
    lab: labValues
  });
}

/**
 * Get correction history for a biomarker
 */
export function getCorrectionHistory(
  userId: string,
  biomarker: string,
  limit: number = 20
): LayeredCorrectionResult[] {
  const auditLogs = getAuditLogs(userId, biomarker, limit);
  
  return auditLogs.map(log => ({
    biomarker: log.biomarker,
    original: log.rppgValue,
    corrected: log.correctedValue,
    delta: log.delta,
    weight: log.weight,
    flag: log.flag as any,
    confidence: {
      score: log.confidence,
      level: log.confidence > 0.7 ? 'high' : log.confidence > 0.4 ? 'medium' : 'low'
    },
    auditLog: log
  }));
}
