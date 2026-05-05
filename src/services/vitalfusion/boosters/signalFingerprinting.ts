/**
 * Booster 2: User-Specific Signal Fingerprinting
 * 
 * Maintains a per-user rPPG signal fingerprint derived from high-confidence scans.
 * Normalizes new scans against the user's fingerprint rather than population averages.
 * Updates fingerprints only when scan confidence exceeds a high threshold.
 */

import { UserSignalFingerprint, BoosterResult } from './types';

// High confidence threshold for fingerprint updates
const CONFIDENCE_THRESHOLD_FOR_UPDATE = 0.75;
const MIN_SCANS_FOR_STABLE_FINGERPRINT = 5;

// In-memory fingerprint store (in production, this would be persisted)
const fingerprintStore: Map<string, UserSignalFingerprint> = new Map();

export class SignalFingerprintingEngine {
  private userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }

  /**
   * Get user's current fingerprint
   */
  getFingerprint(): UserSignalFingerprint | null {
    return fingerprintStore.get(this.userId) || null;
  }

  /**
   * Extract fingerprint features from current scan
   */
  extractFingerprintFeatures(
    odSignals: { R: number[]; G: number[]; B: number[] },
    rppgFeatures: any
  ): UserSignalFingerprint['fingerprint'] {
    const R = odSignals.R || [];
    const G = odSignals.G || [];
    const B = odSignals.B || [];

    // Calculate pulse amplitude
    const avgPulseAmplitude = G.length > 0
      ? (Math.max(...G) - Math.min(...G)) / 255
      : 0.5;

    // Extract SNR from rPPG features
    const avgSNR = rppgFeatures?.SNR_p || 5;

    // HRV baseline
    const hrvBaseline = rppgFeatures?.HRV || 40;

    // Color channel ratios
    const meanR = R.length > 0 ? R.reduce((a, b) => a + b, 0) / R.length : 128;
    const meanG = G.length > 0 ? G.reduce((a, b) => a + b, 0) / G.length : 128;
    const meanB = B.length > 0 ? B.reduce((a, b) => a + b, 0) / B.length : 128;

    const colorChannelRatios = {
      rg: meanR / (meanG || 1),
      rb: meanR / (meanB || 1),
      gb: meanG / (meanB || 1)
    };

    // Simple spectral signature (frequency domain characteristics)
    const spectralSignature = this.computeSpectralSignature(G);

    return {
      avgPulseAmplitude,
      avgSNR,
      hrvBaseline,
      colorChannelRatios,
      spectralSignature
    };
  }

  /**
   * Compute spectral signature from green channel
   */
  private computeSpectralSignature(greenChannel: number[]): number[] {
    if (greenChannel.length < 64) {
      return new Array(8).fill(0);
    }

    // Simple FFT-like spectral decomposition
    const signature: number[] = [];
    const segmentSize = Math.floor(greenChannel.length / 8);

    for (let i = 0; i < 8; i++) {
      const segment = greenChannel.slice(i * segmentSize, (i + 1) * segmentSize);
      const variance = this.calculateVariance(segment);
      signature.push(Math.log(variance + 1));
    }

    return signature;
  }

  private calculateVariance(arr: number[]): number {
    if (arr.length === 0) return 0;
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    return arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / arr.length;
  }

  /**
   * Update fingerprint with new scan data (only if high confidence)
   */
  updateFingerprint(
    odSignals: { R: number[]; G: number[]; B: number[] },
    rppgFeatures: any,
    scanConfidence: number
  ): boolean {
    if (scanConfidence < CONFIDENCE_THRESHOLD_FOR_UPDATE) {
      console.log('📊 Fingerprint: Scan confidence too low for update');
      return false;
    }

    const newFeatures = this.extractFingerprintFeatures(odSignals, rppgFeatures);
    const existing = this.getFingerprint();

    if (!existing) {
      // Create new fingerprint
      const fingerprint: UserSignalFingerprint = {
        userId: this.userId,
        fingerprint: newFeatures,
        scanCount: 1,
        lastUpdated: new Date(),
        confidence: scanConfidence
      };
      fingerprintStore.set(this.userId, fingerprint);
      console.log('📊 Fingerprint: Created new fingerprint');
      return true;
    }

    // Update existing fingerprint with exponential moving average
    const alpha = 0.2; // Learning rate
    const updated: UserSignalFingerprint = {
      userId: this.userId,
      fingerprint: {
        avgPulseAmplitude: existing.fingerprint.avgPulseAmplitude * (1 - alpha) + 
          newFeatures.avgPulseAmplitude * alpha,
        avgSNR: existing.fingerprint.avgSNR * (1 - alpha) + newFeatures.avgSNR * alpha,
        hrvBaseline: existing.fingerprint.hrvBaseline * (1 - alpha) + newFeatures.hrvBaseline * alpha,
        colorChannelRatios: {
          rg: existing.fingerprint.colorChannelRatios.rg * (1 - alpha) + 
            newFeatures.colorChannelRatios.rg * alpha,
          rb: existing.fingerprint.colorChannelRatios.rb * (1 - alpha) + 
            newFeatures.colorChannelRatios.rb * alpha,
          gb: existing.fingerprint.colorChannelRatios.gb * (1 - alpha) + 
            newFeatures.colorChannelRatios.gb * alpha,
        },
        spectralSignature: existing.fingerprint.spectralSignature.map((v, i) => 
          v * (1 - alpha) + (newFeatures.spectralSignature[i] || 0) * alpha
        )
      },
      scanCount: existing.scanCount + 1,
      lastUpdated: new Date(),
      confidence: existing.confidence * (1 - alpha) + scanConfidence * alpha
    };

    fingerprintStore.set(this.userId, updated);
    console.log(`📊 Fingerprint: Updated (scan #${updated.scanCount})`);
    return true;
  }

  /**
   * Normalize biomarker based on user's fingerprint
   */
  normalizeWithFingerprint(
    biomarker: string,
    value: number,
    currentFeatures: any
  ): { normalizedValue: number; adjustment: number } {
    const fingerprint = this.getFingerprint();

    if (!fingerprint || fingerprint.scanCount < MIN_SCANS_FOR_STABLE_FINGERPRINT) {
      return { normalizedValue: value, adjustment: 0 };
    }

    // Calculate deviation from user's baseline
    let adjustment = 0;

    switch (biomarker) {
      case 'HR':
      case 'HRV_ms':
        // Adjust based on HRV baseline deviation
        const hrvDeviation = (currentFeatures?.HRV || fingerprint.fingerprint.hrvBaseline) / 
          fingerprint.fingerprint.hrvBaseline;
        adjustment = value * (hrvDeviation - 1) * 0.1;
        break;

      case 'SpO2':
      case 'Hb':
        // Adjust based on pulse amplitude deviation
        const paDeviation = (currentFeatures?.PA || fingerprint.fingerprint.avgPulseAmplitude) / 
          fingerprint.fingerprint.avgPulseAmplitude;
        adjustment = value * (paDeviation - 1) * 0.05;
        break;

      default:
        // No specific adjustment
        break;
    }

    const normalizedValue = value + adjustment;
    return { normalizedValue, adjustment };
  }

  /**
   * Apply fingerprinting booster
   */
  apply(
    biomarkers: Record<string, { value: number; confidence: number }>,
    odSignals: { R: number[]; G: number[]; B: number[] },
    rppgFeatures: any
  ): BoosterResult {
    const fingerprint = this.getFingerprint();
    const warnings: string[] = [];
    const metadata: Record<string, any> = {
      hasFingerprint: !!fingerprint,
      scanCount: fingerprint?.scanCount || 0
    };

    // Update fingerprint if high confidence
    const avgConfidence = Object.values(biomarkers)
      .reduce((sum, b) => sum + b.confidence, 0) / Object.keys(biomarkers).length;
    
    this.updateFingerprint(odSignals, rppgFeatures, avgConfidence);

    // Calculate confidence modifier based on fingerprint stability
    let confidenceModifier = 1.0;
    
    if (fingerprint && fingerprint.scanCount >= MIN_SCANS_FOR_STABLE_FINGERPRINT) {
      // Boost confidence for users with stable fingerprints
      confidenceModifier = 1.1;
      metadata.fingerprintStable = true;
    } else if (fingerprint) {
      warnings.push('Building user signal fingerprint (not yet stable)');
      metadata.fingerprintStable = false;
    } else {
      warnings.push('No prior signal fingerprint available');
    }

    return {
      success: true,
      confidenceModifier,
      warnings,
      metadata
    };
  }

  /**
   * Clear fingerprint data
   */
  reset(): void {
    fingerprintStore.delete(this.userId);
  }
}

// Factory function
export function createFingerprintingEngine(userId: string): SignalFingerprintingEngine {
  return new SignalFingerprintingEngine(userId);
}
