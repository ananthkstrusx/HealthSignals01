/**
 * Boosters 7-12: Additional Accuracy Boosters
 * Consolidated implementation for remaining boosters
 */

import { BoosterResult, SalvageState, ArtifactDetectionResult, ScanContextProfile } from './types';

// ============================================
// Booster 7: Synthetic Pathophysiology Augmentation (Calibration Only)
// ============================================
export class SyntheticAugmentationEngine {
  private mode: 'training' | 'calibration' | 'validation' | 'disabled' = 'disabled';

  setMode(mode: 'training' | 'calibration' | 'validation' | 'disabled'): void {
    this.mode = mode;
  }

  apply(): BoosterResult {
    // Only active in calibration/training modes, not production
    return {
      success: true,
      confidenceModifier: 1.0,
      warnings: this.mode !== 'disabled' ? ['Synthetic augmentation active (calibration mode)'] : [],
      metadata: { mode: this.mode, productionSafe: this.mode === 'disabled' }
    };
  }
}

// ============================================
// Booster 8: Real-Time Signal Salvage Logic
// ============================================
export class SignalSalvageEngine {
  private salvageState: SalvageState = {
    isActive: false,
    lastGoodWindow: null,
    forwardPrediction: null,
    degradationDurationMs: 0
  };
  private degradationStartTime: number | null = null;
  private readonly MAX_SALVAGE_DURATION_MS = 5000;

  updateSignalQuality(quality: number, biomarkers: Record<string, { value: number; confidence: number }>): void {
    if (quality >= 0.5) {
      // Good signal - store as last good window
      this.salvageState.lastGoodWindow = {
        timestamp: new Date(),
        values: Object.fromEntries(Object.entries(biomarkers).map(([k, v]) => [k, v.value])),
        confidence: quality
      };
      this.salvageState.isActive = false;
      this.degradationStartTime = null;
    } else if (this.salvageState.lastGoodWindow) {
      // Signal degraded - activate salvage
      if (!this.degradationStartTime) {
        this.degradationStartTime = Date.now();
      }
      this.salvageState.degradationDurationMs = Date.now() - this.degradationStartTime;
      this.salvageState.isActive = this.salvageState.degradationDurationMs < this.MAX_SALVAGE_DURATION_MS;
    }
  }

  apply(currentQuality: number, biomarkers: Record<string, { value: number; confidence: number }>): BoosterResult {
    this.updateSignalQuality(currentQuality, biomarkers);
    const warnings: string[] = [];
    let confidenceModifier = 1.0;

    if (this.salvageState.isActive && this.salvageState.lastGoodWindow) {
      const ageFactor = 1 - (this.salvageState.degradationDurationMs / this.MAX_SALVAGE_DURATION_MS) * 0.3;
      confidenceModifier = this.salvageState.lastGoodWindow.confidence * ageFactor;
      warnings.push('Using signal salvage from last good window');
    } else if (currentQuality < 0.3) {
      confidenceModifier = 0.5;
      warnings.push('Poor signal quality - results may be unreliable');
    }

    return {
      success: true,
      confidenceModifier: Math.max(0.4, confidenceModifier),
      warnings,
      metadata: { salvageActive: this.salvageState.isActive, degradationMs: this.salvageState.degradationDurationMs }
    };
  }

  reset(): void {
    this.salvageState = { isActive: false, lastGoodWindow: null, forwardPrediction: null, degradationDurationMs: 0 };
    this.degradationStartTime = null;
  }
}

// ============================================
// Booster 10: Digital Twin Feedback Integration
// ============================================
export class DigitalTwinFeedbackEngine {
  private priors: { age?: number; conditions?: string[]; medications?: string[] } = {};

  setPriors(age?: number, conditions?: string[], medications?: string[]): void {
    this.priors = { age, conditions, medications };
  }

  apply(biomarkers: Record<string, { value: number; confidence: number }>): BoosterResult {
    const warnings: string[] = [];
    let confidenceModifier = 1.0;
    const adjustments: Record<string, number> = {};

    // Age-based adjustments
    if (this.priors.age) {
      if (this.priors.age > 65) {
        // Elderly: expect higher BP, lower HRV
        if (biomarkers.HRV_ms?.value > 80) adjustments.HRV_ms = -0.05;
      }
    }

    // Condition-based adjustments
    if (this.priors.conditions?.includes('hypertension')) {
      if (biomarkers.SBP?.value < 110) {
        warnings.push('Low BP unusual for hypertension history');
        confidenceModifier -= 0.05;
      }
    }

    if (this.priors.conditions?.includes('diabetes')) {
      if (biomarkers.HbA1C?.value < 5.0) {
        warnings.push('Low HbA1C unusual for diabetes history');
        confidenceModifier -= 0.05;
      }
    }

    return {
      success: true,
      confidenceModifier: Math.max(0.7, confidenceModifier),
      warnings,
      metadata: { priorsApplied: Object.keys(this.priors).length > 0, adjustments }
    };
  }
}

// ============================================
// Booster 11: Scan-Context Metadata Learning
// ============================================
const contextProfiles: Map<string, ScanContextProfile> = new Map();

export class ScanContextEngine {
  private deviceId: string;

  constructor(deviceId: string = 'unknown') {
    this.deviceId = deviceId;
  }

  detectContext(): ScanContextProfile {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    return {
      device: this.deviceId,
      cameraModel: undefined,
      os: /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : 'Desktop',
      osVersion: '',
      frameRate: 30,
      correctionFactors: this.getCorrectionFactors()
    };
  }

  private getCorrectionFactors(): Record<string, number> {
    const existing = contextProfiles.get(this.deviceId);
    return existing?.correctionFactors || { HR: 1.0, SpO2: 1.0, BP: 1.0 };
  }

  updateProfile(scanResults: Record<string, number>, referenceValues?: Record<string, number>): void {
    if (!referenceValues) return;
    const existing = contextProfiles.get(this.deviceId) || this.detectContext();
    
    for (const [key, refValue] of Object.entries(referenceValues)) {
      if (scanResults[key] && refValue > 0) {
        const ratio = refValue / scanResults[key];
        existing.correctionFactors[key] = (existing.correctionFactors[key] || 1) * 0.9 + ratio * 0.1;
      }
    }
    contextProfiles.set(this.deviceId, existing);
  }

  apply(): BoosterResult {
    const profile = this.detectContext();
    return {
      success: true,
      confidenceModifier: 1.0,
      warnings: [],
      metadata: { context: profile }
    };
  }
}

// ============================================
// Booster 12: Anti-Gaming and Artifact Detection
// ============================================
export class ArtifactDetectionEngine {
  detectArtifacts(odSignals: { R: number[]; G: number[]; B: number[] }, motionScore: number): ArtifactDetectionResult {
    const G = odSignals.G || [];
    let artifactType: ArtifactDetectionResult['artifactType'] = null;
    let confidence = 0;

    // Motion artifact detection
    if (motionScore > 0.5) {
      artifactType = 'motion';
      confidence = motionScore;
    }

    // Synthetic/manipulation detection (too perfect signal)
    if (G.length > 100) {
      const variance = G.reduce((sum, v, i, arr) => {
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        return sum + Math.pow(v - mean, 2);
      }, 0) / G.length;
      
      if (variance < 0.5) {
        artifactType = 'synthetic';
        confidence = 0.7;
      }
    }

    return {
      artifactDetected: artifactType !== null,
      artifactType,
      confidence,
      suppressAlerts: artifactType !== null
    };
  }

  apply(odSignals: { R: number[]; G: number[]; B: number[] }, motionScore: number = 0.1): BoosterResult {
    const result = this.detectArtifacts(odSignals, motionScore);
    const warnings: string[] = [];
    let confidenceModifier = 1.0;

    if (result.artifactDetected) {
      confidenceModifier = 1 - result.confidence * 0.4;
      warnings.push(`Artifact detected: ${result.artifactType}`);
    }

    return {
      success: true,
      confidenceModifier: Math.max(0.5, confidenceModifier),
      warnings,
      metadata: { artifactResult: result }
    };
  }
}

// Factory functions
export const createSyntheticEngine = () => new SyntheticAugmentationEngine();
export const createSalvageEngine = () => new SignalSalvageEngine();
export const createDigitalTwinFeedbackEngine = () => new DigitalTwinFeedbackEngine();
export const createScanContextEngine = (deviceId?: string) => new ScanContextEngine(deviceId);
export const createArtifactDetectionEngine = () => new ArtifactDetectionEngine();
