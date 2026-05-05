/**
 * Accuracy Booster Orchestrator
 * 
 * Integrates all 12 accuracy boosters into a unified background pipeline.
 * Runs asynchronously without blocking scan completion.
 * Degrades gracefully under poor signal conditions.
 */

import { BoosterOrchestrationResult, BoosterContext, ConfidenceOutput } from './types';
import { createPlausibilityEngine } from './physiologicalPlausibility';
import { createFingerprintingEngine } from './signalFingerprinting';
import { createMicroRegionEngine } from './microRegionConfidence';
import { createIlluminationEngine } from './illuminationCalibration';
import { createCouplingEngine } from './cardioRespiratoryCoupling';
import { createTemporalEngine } from './temporalTruthModeling';
import { 
  createSyntheticEngine, 
  createSalvageEngine, 
  createDigitalTwinFeedbackEngine,
  createScanContextEngine,
  createArtifactDetectionEngine 
} from './additionalBoosters';
import { confidenceArchitecture } from './confidenceArchitecture';

export class AccuracyBoosterOrchestrator {
  private context: BoosterContext;
  private boostersApplied: string[] = [];
  private warnings: string[] = [];

  constructor(context: BoosterContext) {
    this.context = context;
  }

  /**
   * Run all boosters asynchronously in background
   */
  async runAllBoosters(
    biomarkers: Record<string, { value: number; confidence: number }>,
    odSignals: { R: number[]; G: number[]; B: number[] },
    rppgFeatures?: any
  ): Promise<BoosterOrchestrationResult> {
    const startTime = performance.now();
    this.boostersApplied = [];
    this.warnings = [];

    let cumulativeConfidenceModifier = 1.0;
    const originalBiomarkers = { ...biomarkers };

    // Run boosters in parallel where possible
    const boosterPromises = [
      this.runBooster1(biomarkers),
      this.runBooster2(biomarkers, odSignals, rppgFeatures),
      this.runBooster3(biomarkers, odSignals.G),
      this.runBooster4(biomarkers, odSignals),
      this.runBooster5(biomarkers),
      this.runBooster6(biomarkers),
      this.runBooster7(),
      this.runBooster8(biomarkers, this.context.signalQuality),
      this.runBooster10(biomarkers),
      this.runBooster11(),
      this.runBooster12(odSignals)
    ];

    const results = await Promise.all(boosterPromises);

    // Aggregate results
    for (const result of results) {
      if (result) {
        cumulativeConfidenceModifier *= result.confidenceModifier;
        this.warnings.push(...result.warnings);
      }
    }

    // Apply cumulative confidence modifier
    const adjustedBiomarkers: Record<string, { value: number; confidence: number }> = {};
    for (const [key, data] of Object.entries(biomarkers)) {
      adjustedBiomarkers[key] = {
        value: data.value,
        confidence: Math.max(0.1, Math.min(1.0, data.confidence * cumulativeConfidenceModifier))
      };
    }

    // Transform to confidence-first output (Booster 9)
    const confidenceFirstOutput = confidenceArchitecture.transform(adjustedBiomarkers);
    this.boostersApplied.push('Booster 9: Confidence-First Architecture');

    const processingTimeMs = performance.now() - startTime;

    return {
      originalBiomarkers,
      boostedBiomarkers: confidenceFirstOutput.estimates,
      boostersApplied: this.boostersApplied,
      overallConfidenceLevel: confidenceFirstOutput.overallConfidence,
      processingTimeMs,
      warnings: this.warnings,
      rescanRecommended: confidenceFirstOutput.rescanRecommended
    };
  }

  private async runBooster1(biomarkers: Record<string, { value: number; confidence: number }>) {
    try {
      const engine = createPlausibilityEngine(this.context.sessionId);
      const result = engine.applyCorrections(biomarkers);
      this.boostersApplied.push('Booster 1: Physiological Plausibility');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster2(biomarkers: Record<string, { value: number; confidence: number }>, odSignals: any, rppgFeatures: any) {
    try {
      const engine = createFingerprintingEngine(this.context.userId);
      const result = engine.apply(biomarkers, odSignals, rppgFeatures);
      this.boostersApplied.push('Booster 2: Signal Fingerprinting');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster3(biomarkers: Record<string, { value: number; confidence: number }>, greenChannel: number[]) {
    try {
      const engine = createMicroRegionEngine();
      const result = engine.apply(biomarkers, greenChannel);
      this.boostersApplied.push('Booster 3: Micro-Region Confidence');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster4(biomarkers: Record<string, { value: number; confidence: number }>, odSignals: any) {
    try {
      const engine = createIlluminationEngine();
      const result = engine.apply(biomarkers, odSignals);
      this.boostersApplied.push('Booster 4: Illumination Calibration');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster5(biomarkers: Record<string, { value: number; confidence: number }>) {
    try {
      const engine = createCouplingEngine();
      const result = engine.apply(biomarkers);
      this.boostersApplied.push('Booster 5: Cardio-Respiratory Coupling');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster6(biomarkers: Record<string, { value: number; confidence: number }>) {
    try {
      const engine = createTemporalEngine(this.context.userId);
      const result = engine.apply(biomarkers);
      this.boostersApplied.push('Booster 6: Temporal Truth Modeling');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster7() {
    try {
      const engine = createSyntheticEngine();
      const result = engine.apply();
      this.boostersApplied.push('Booster 7: Synthetic Augmentation (Calibration)');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster8(biomarkers: Record<string, { value: number; confidence: number }>, quality: number) {
    try {
      const engine = createSalvageEngine();
      const result = engine.apply(quality, biomarkers);
      this.boostersApplied.push('Booster 8: Signal Salvage');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster10(biomarkers: Record<string, { value: number; confidence: number }>) {
    try {
      const engine = createDigitalTwinFeedbackEngine();
      const result = engine.apply(biomarkers);
      this.boostersApplied.push('Booster 10: Digital Twin Feedback');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster11() {
    try {
      const engine = createScanContextEngine(this.context.deviceId);
      const result = engine.apply();
      this.boostersApplied.push('Booster 11: Scan-Context Metadata');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }

  private async runBooster12(odSignals: any) {
    try {
      const engine = createArtifactDetectionEngine();
      const result = engine.apply(odSignals);
      this.boostersApplied.push('Booster 12: Artifact Detection');
      return result;
    } catch { return { confidenceModifier: 1.0, warnings: [] }; }
  }
}

export function createBoosterOrchestrator(context: BoosterContext): AccuracyBoosterOrchestrator {
  return new AccuracyBoosterOrchestrator(context);
}
