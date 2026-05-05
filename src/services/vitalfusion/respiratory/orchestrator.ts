/**
 * VitalFusion AI - Respiratory Dynamics Orchestrator
 * Coordinates all respiratory modules for single-scan processing
 */

import {
  RespiratorySignalInput,
  RespiratoryDynamicsResult
} from './types';
import { respiratorySignalExtractor } from './signalExtraction';
import { respiratoryRateEstimator } from './rrEstimation';
import { respiratoryEffortAnalyzer } from './effortIndex';
import { breathVariabilityAnalyzer } from './breathVariability';
import { cardiopulmonaryCoherenceScorer } from './cardiopulmonaryCoherence';
import { temporalRespiratoryGovernance } from './temporalGovernance';
import { respiratoryConfidenceIntegrator } from './confidenceIntegration';

const RESPIRATORY_DISCLAIMER = 
  "Respiratory dynamics are inferred from optical cardiopulmonary signals and are intended for " +
  "screening and monitoring support only. They do not constitute a medical diagnosis.";

export class RespiratoryDynamicsOrchestrator {
  /**
   * Process a scan and extract respiratory dynamics
   * This runs in the background without blocking vitals estimation
   */
  async processAsync(
    input: RespiratorySignalInput,
    vitals: {
      heartRate: number;
      hrvRmssd: number;
      hrvSdnn: number;
      spO2: number;
    }
  ): Promise<RespiratoryDynamicsResult> {
    const startTime = Date.now();
    
    try {
      // MODULE 1: Extract respiratory signal
      const signalOutput = respiratorySignalExtractor.extract(input);
      
      // MODULE 2: Estimate respiratory rate
      const rrOutput = respiratoryRateEstimator.estimate(
        signalOutput.rawRespiratorySignal,
        input.frameRate,
        signalOutput.signalQualityScore
      );
      
      // MODULE 3: Analyze respiratory effort
      const effortOutput = respiratoryEffortAnalyzer.analyze(
        signalOutput.rawRespiratorySignal,
        vitals.heartRate,
        vitals.hrvRmssd,
        signalOutput.signalQualityScore
      );
      
      // MODULE 4: Analyze breath variability
      const variabilityOutput = breathVariabilityAnalyzer.analyze(
        signalOutput.rawRespiratorySignal,
        input.frameRate,
        rrOutput.estimatedRR
      );
      
      // MODULE 5: Compute cardiopulmonary coherence
      const coherenceOutput = cardiopulmonaryCoherenceScorer.score(
        vitals.heartRate,
        vitals.hrvRmssd,
        vitals.hrvSdnn,
        rrOutput.estimatedRR,
        effortOutput.classification,
        vitals.spO2
      );
      
      // MODULE 6: Apply temporal and circadian governance
      const temporalOutput = temporalRespiratoryGovernance.govern(
        rrOutput.estimatedRR,
        rrOutput.rrConfidence,
        new Date()
      );
      
      // MODULE 7: Integrate confidence scores
      const confidenceOutput = respiratoryConfidenceIntegrator.integrate(
        signalOutput.signalQualityScore,
        rrOutput.rrConfidence,
        effortOutput.effortIndex,
        variabilityOutput.rhythmStabilityScore,
        coherenceOutput.coherenceScore,
        temporalOutput.temporalStabilityScore,
        temporalOutput.circadianAlignmentScore
      );

      return {
        respiratoryRate: rrOutput.estimatedRR,
        rrConfidence: rrOutput.rrConfidence,
        effortClassification: effortOutput.classification,
        effortIndex: effortOutput.effortIndex,
        breathVariability: variabilityOutput.variabilityScore,
        rhythmStability: variabilityOutput.rhythmStabilityScore,
        cardiopulmonaryCoherence: coherenceOutput.coherenceScore,
        temporalStability: temporalOutput.temporalStabilityScore,
        circadianAlignment: temporalOutput.circadianAlignmentScore,
        unifiedConfidenceAdjustment: confidenceOutput.unifiedConfidenceAdjustment,
        disclaimer: RESPIRATORY_DISCLAIMER,
        rawSignal: signalOutput.rawRespiratorySignal,
        processingMetadata: {
          extractionMethod: signalOutput.extractionMethod,
          scanDurationMs: input.scanDurationMs,
          frameRate: input.frameRate,
          timestamp: new Date().toISOString()
        }
      };
    } catch (error) {
      console.error('Respiratory dynamics processing error:', error);
      return this.createFallbackResult(input);
    }
  }

  /**
   * Synchronous version for immediate processing
   */
  process(
    input: RespiratorySignalInput,
    vitals: {
      heartRate: number;
      hrvRmssd: number;
      hrvSdnn: number;
      spO2: number;
    }
  ): RespiratoryDynamicsResult {
    try {
      // MODULE 1: Extract respiratory signal
      const signalOutput = respiratorySignalExtractor.extract(input);
      
      // MODULE 2: Estimate respiratory rate
      const rrOutput = respiratoryRateEstimator.estimate(
        signalOutput.rawRespiratorySignal,
        input.frameRate,
        signalOutput.signalQualityScore
      );
      
      // MODULE 3: Analyze respiratory effort
      const effortOutput = respiratoryEffortAnalyzer.analyze(
        signalOutput.rawRespiratorySignal,
        vitals.heartRate,
        vitals.hrvRmssd,
        signalOutput.signalQualityScore
      );
      
      // MODULE 4: Analyze breath variability
      const variabilityOutput = breathVariabilityAnalyzer.analyze(
        signalOutput.rawRespiratorySignal,
        input.frameRate,
        rrOutput.estimatedRR
      );
      
      // MODULE 5: Compute cardiopulmonary coherence
      const coherenceOutput = cardiopulmonaryCoherenceScorer.score(
        vitals.heartRate,
        vitals.hrvRmssd,
        vitals.hrvSdnn,
        rrOutput.estimatedRR,
        effortOutput.classification,
        vitals.spO2
      );
      
      // MODULE 6: Apply temporal and circadian governance
      const temporalOutput = temporalRespiratoryGovernance.govern(
        rrOutput.estimatedRR,
        rrOutput.rrConfidence,
        new Date()
      );
      
      // MODULE 7: Integrate confidence scores
      const confidenceOutput = respiratoryConfidenceIntegrator.integrate(
        signalOutput.signalQualityScore,
        rrOutput.rrConfidence,
        effortOutput.effortIndex,
        variabilityOutput.rhythmStabilityScore,
        coherenceOutput.coherenceScore,
        temporalOutput.temporalStabilityScore,
        temporalOutput.circadianAlignmentScore
      );

      return {
        respiratoryRate: rrOutput.estimatedRR,
        rrConfidence: rrOutput.rrConfidence,
        effortClassification: effortOutput.classification,
        effortIndex: effortOutput.effortIndex,
        breathVariability: variabilityOutput.variabilityScore,
        rhythmStability: variabilityOutput.rhythmStabilityScore,
        cardiopulmonaryCoherence: coherenceOutput.coherenceScore,
        temporalStability: temporalOutput.temporalStabilityScore,
        circadianAlignment: temporalOutput.circadianAlignmentScore,
        unifiedConfidenceAdjustment: confidenceOutput.unifiedConfidenceAdjustment,
        disclaimer: RESPIRATORY_DISCLAIMER,
        rawSignal: signalOutput.rawRespiratorySignal,
        processingMetadata: {
          extractionMethod: signalOutput.extractionMethod,
          scanDurationMs: input.scanDurationMs,
          frameRate: input.frameRate,
          timestamp: new Date().toISOString()
        }
      };
    } catch (error) {
      console.error('Respiratory dynamics processing error:', error);
      return this.createFallbackResult(input);
    }
  }

  /**
   * Compute vitals confidence adjustment based on respiratory analysis
   */
  getVitalsConfidenceAdjustment(result: RespiratoryDynamicsResult): number {
    return respiratoryConfidenceIntegrator.computeVitalsConfidenceAdjustment(
      result.unifiedConfidenceAdjustment,
      result.cardiopulmonaryCoherence
    );
  }

  /**
   * Create fallback result for error cases
   */
  private createFallbackResult(input: RespiratorySignalInput): RespiratoryDynamicsResult {
    return {
      respiratoryRate: 15,
      rrConfidence: 0.3,
      effortClassification: 'normal',
      effortIndex: 0.5,
      breathVariability: 0.5,
      rhythmStability: 0.5,
      cardiopulmonaryCoherence: 0.5,
      temporalStability: 0.5,
      circadianAlignment: 0.5,
      unifiedConfidenceAdjustment: 0.4,
      disclaimer: RESPIRATORY_DISCLAIMER,
      processingMetadata: {
        extractionMethod: 'fusion',
        scanDurationMs: input.scanDurationMs,
        frameRate: input.frameRate,
        timestamp: new Date().toISOString()
      }
    };
  }

  /**
   * Reset temporal state (for new sessions)
   */
  resetTemporalState(): void {
    temporalRespiratoryGovernance.reset();
  }
}

export const respiratoryDynamicsOrchestrator = new RespiratoryDynamicsOrchestrator();
