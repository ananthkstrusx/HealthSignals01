/**
 * Layer 9: Longitudinal Personalization
 * Ticket 9.1: Individual Baseline Correction
 */

/**
 * User Baseline
 */
export interface UserBaseline {
  userId: string;
  biomarker: string;
  baselineValue: number;
  correctionDelta: number; // Δ = y_gold - y_pred
  measurementCount: number;
  lastUpdated: string;
  confidence: number; // Increases with more measurements
}

/**
 * Gold Standard Measurement (reference from medical device)
 */
export interface GoldStandardMeasurement {
  biomarker: string;
  goldValue: number; // From clinical device
  predictedValue: number; // From VitalFusion
  timestamp: string;
}

/**
 * Personalization Result
 */
export interface PersonalizationResult {
  rawValue: number;
  personalizedValue: number;
  correctionApplied: number;
  baseline: UserBaseline | null;
  isPersonalized: boolean;
}

/**
 * Longitudinal Personalization Engine
 */
export class LongitudinalPersonalizationEngine {
  private baselines: Map<string, Map<string, UserBaseline>>; // userId -> biomarker -> baseline
  private minMeasurementsForPersonalization: number = 3;
  
  constructor() {
    this.baselines = new Map();
  }
  
  /**
   * Apply personalized correction
   */
  async applyPersonalization(
    userId: string,
    biomarker: string,
    predictedValue: number
  ): Promise<PersonalizationResult> {
    // Load user baseline if not cached
    await this.loadBaseline(userId, biomarker);
    
    const baseline = this.getBaseline(userId, biomarker);
    
    if (!baseline || baseline.measurementCount < this.minMeasurementsForPersonalization) {
      // Not enough data for personalization
      return {
        rawValue: predictedValue,
        personalizedValue: predictedValue,
        correctionApplied: 0,
        baseline: baseline || null,
        isPersonalized: false
      };
    }
    
    // Apply baseline correction
    const personalizedValue = predictedValue + baseline.correctionDelta;
    
    return {
      rawValue: predictedValue,
      personalizedValue,
      correctionApplied: baseline.correctionDelta,
      baseline,
      isPersonalized: true
    };
  }
  
  /**
   * Update baseline with new gold standard measurement
   */
  async updateBaseline(
    userId: string,
    measurement: GoldStandardMeasurement
  ): Promise<UserBaseline> {
    const { biomarker, goldValue, predictedValue, timestamp } = measurement;
    
    // Calculate delta
    const delta = goldValue - predictedValue;
    
    // Load existing baseline
    await this.loadBaseline(userId, biomarker);
    let baseline = this.getBaseline(userId, biomarker);
    
    if (!baseline) {
      // Create new baseline
      baseline = {
        userId,
        biomarker,
        baselineValue: goldValue,
        correctionDelta: delta,
        measurementCount: 1,
        lastUpdated: timestamp,
        confidence: 0.3 // Low confidence with only 1 measurement
      };
    } else {
      // Update existing baseline with exponential moving average
      const alpha = 0.3; // Weight for new measurement
      baseline.correctionDelta = alpha * delta + (1 - alpha) * baseline.correctionDelta;
      baseline.baselineValue = alpha * goldValue + (1 - alpha) * baseline.baselineValue;
      baseline.measurementCount += 1;
      baseline.lastUpdated = timestamp;
      
      // Increase confidence with more measurements (max 0.95)
      baseline.confidence = Math.min(0.95, 0.3 + 0.13 * Math.log(baseline.measurementCount));
    }
    
    // Cache baseline
    this.setBaseline(userId, biomarker, baseline);
    
    // Save to database
    await this.saveBaseline(baseline);
    
    return baseline;
  }
  
  /**
   * Load baseline from cache (in-memory for now)
   */
  private async loadBaseline(userId: string, biomarker: string): Promise<void> {
    // In-memory only for now. TODO: Add database persistence
    return;
  }
  
  /**
   * Save baseline (in-memory for now)
   */
  private async saveBaseline(baseline: UserBaseline): Promise<void> {
    // In-memory only for now. TODO: Add database persistence
    return;
  }
  
  /**
   * Get baseline from cache
   */
  private getBaseline(userId: string, biomarker: string): UserBaseline | undefined {
    return this.baselines.get(userId)?.get(biomarker);
  }
  
  /**
   * Set baseline in cache
   */
  private setBaseline(userId: string, biomarker: string, baseline: UserBaseline): void {
    if (!this.baselines.has(userId)) {
      this.baselines.set(userId, new Map());
    }
    this.baselines.get(userId)!.set(biomarker, baseline);
  }
  
  /**
   * Get all baselines for user (from cache)
   */
  async getUserBaselines(userId: string): Promise<UserBaseline[]> {
    const userBaselines = this.baselines.get(userId);
    if (!userBaselines) return [];
    return Array.from(userBaselines.values());
  }
  
  /**
   * Reset baseline
   */
  async resetBaseline(userId: string, biomarker: string): Promise<void> {
    this.baselines.get(userId)?.delete(biomarker);
  }
  
  /**
   * Clear all cached baselines
   */
  clearCache(): void {
    this.baselines.clear();
  }
}

/**
 * Create longitudinal personalization engine
 */
export const createPersonalizationEngine = (): LongitudinalPersonalizationEngine => {
  return new LongitudinalPersonalizationEngine();
};
