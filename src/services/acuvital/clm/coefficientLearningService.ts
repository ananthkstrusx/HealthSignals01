/**
 * CLM: Coefficient Learning Service
 * 
 * Gradient-based coefficient learning per scan.
 * Uncalibrated: k_new = k + β * gradient - λ(k - k_synthetic), clamped
 * Calibrated: delegates to frozen learning in CAAE engine.
 * All changes logged via audit service.
 */

import { coefficientAuditService } from './coefficientAuditService';
import { applyFrozenLearning } from '@/services/acuvital/cglLite/calibratedCoefficientEngine';
import type { CalibratedCoefficientConfig } from '@/services/acuvital/cglLite/types';

export interface LearningParams {
  beta: number;        // learning rate (base, scaled by confidence)
  lambda: number;      // synthetic anchor strength
  kMin: number;        // lower bound
  kMax: number;        // upper bound
}

/** Default learning params — should be overridden from DB config */
const DEFAULT_PARAMS: LearningParams = {
  beta: 0.005,
  lambda: 0.01,
  kMin: 0.5,
  kMax: 2.0,
};

class CoefficientLearningService {
  /**
   * Update a coefficient based on prediction error.
   * 
   * @param k - current coefficient value
   * @param kSynthetic - synthetic ground truth coefficient
   * @param error - prediction error (positive = underestimate)
   * @param confidence - system confidence [0, 1]
   * @param mode - 'active' (uncalibrated) or 'passive' (calibrated)
   * @param params - optional learning parameters
   */
  updateCoefficient(
    k: number,
    kSynthetic: number,
    error: number,
    confidence: number,
    mode: 'active' | 'passive',
    calibratedConfig?: CalibratedCoefficientConfig,
    params: LearningParams = DEFAULT_PARAMS
  ): number {
    if (mode === 'passive' && calibratedConfig) {
      // Calibrated: frozen learning (very slow alignment)
      return applyFrozenLearning(k, kSynthetic, calibratedConfig);
    }

    // Uncalibrated: active gradient-based learning
    const effectiveBeta = params.beta * confidence;

    // Simple gradient: direction of error
    const gradient = error > 0 ? 1 : -1;

    // Update: k + β*gradient - λ(k - k_synthetic)
    let kNew = k + effectiveBeta * gradient - params.lambda * (k - kSynthetic);

    // Clamp to valid range
    kNew = Math.max(params.kMin, Math.min(params.kMax, kNew));

    return kNew;
  }

  /**
   * Apply a learning update and log the change.
   */
  async applyAndLog(
    userId: string,
    coefficientName: string,
    currentK: number,
    kSynthetic: number,
    error: number,
    confidence: number,
    mode: 'active' | 'passive',
    version: string,
    calibratedConfig?: CalibratedCoefficientConfig,
    params?: LearningParams
  ): Promise<number> {
    const newK = this.updateCoefficient(currentK, kSynthetic, error, confidence, mode, calibratedConfig, params);

    if (Math.abs(newK - currentK) > 1e-6) {
      await coefficientAuditService.logChange(
        userId,
        coefficientName,
        currentK,
        newK,
        `${mode} learning: error=${error.toFixed(4)}, conf=${confidence.toFixed(3)}`,
        'learning',
        version,
        version
      );
    }

    return newK;
  }
}

export const coefficientLearningService = new CoefficientLearningService();
