/**
 * Layer 10: Clinical Validation Loop
 * Ticket 10.1: Rolling RMSE computation stratified by cohorts
 */

export interface ValidationMetrics {
  biomarker: string;
  rmse: number;
  mae: number;
  r2: number;
  bias: number;
  sampleSize: number;
}

export interface StratifiedMetrics {
  overall: ValidationMetrics;
  byDevice: Record<string, ValidationMetrics>;
  bySkinTone: Record<string, ValidationMetrics>;
  byLighting: Record<string, ValidationMetrics>;
  byBMI: Record<string, ValidationMetrics>;
  byEthnicity: Record<string, ValidationMetrics>;
  byAge: Record<string, ValidationMetrics>;
}

export interface ValidationSample {
  biomarker: string;
  predicted: number;
  goldStandard: number;
  device: string;
  fitzpatrickType: number;
  bmi: number;
  age: number;
  ethnicity: string;
  lqi: number;
  timestamp: Date;
}

export class ValidationPipeline {
  private samples: ValidationSample[] = [];
  private maxSamples = 1000;

  /**
   * Add validation sample
   */
  addSample(sample: ValidationSample): void {
    this.samples.push(sample);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }
  }

  /**
   * Calculate RMSE
   */
  calculateRMSE(predicted: number[], actual: number[]): number {
    const mse = predicted.reduce((sum, p, i) => sum + Math.pow(p - actual[i], 2), 0) / predicted.length;
    return Math.sqrt(mse);
  }

  /**
   * Calculate MAE (Mean Absolute Error)
   */
  calculateMAE(predicted: number[], actual: number[]): number {
    return predicted.reduce((sum, p, i) => sum + Math.abs(p - actual[i]), 0) / predicted.length;
  }

  /**
   * Calculate R² (Coefficient of Determination)
   */
  calculateR2(predicted: number[], actual: number[]): number {
    const mean = actual.reduce((sum, a) => sum + a, 0) / actual.length;
    const ssTotal = actual.reduce((sum, a) => sum + Math.pow(a - mean, 2), 0);
    const ssResidual = predicted.reduce((sum, p, i) => sum + Math.pow(actual[i] - p, 2), 0);
    return 1 - (ssResidual / ssTotal);
  }

  /**
   * Calculate bias
   */
  calculateBias(predicted: number[], actual: number[]): number {
    return predicted.reduce((sum, p, i) => sum + (p - actual[i]), 0) / predicted.length;
  }

  /**
   * Get metrics for biomarker
   */
  getMetrics(biomarker: string, filter?: (s: ValidationSample) => boolean): ValidationMetrics {
    const samples = this.samples.filter(s => s.biomarker === biomarker && (!filter || filter(s)));
    
    if (samples.length === 0) {
      return {
        biomarker,
        rmse: 0,
        mae: 0,
        r2: 0,
        bias: 0,
        sampleSize: 0,
      };
    }

    const predicted = samples.map(s => s.predicted);
    const actual = samples.map(s => s.goldStandard);

    return {
      biomarker,
      rmse: this.calculateRMSE(predicted, actual),
      mae: this.calculateMAE(predicted, actual),
      r2: this.calculateR2(predicted, actual),
      bias: this.calculateBias(predicted, actual),
      sampleSize: samples.length,
    };
  }

  /**
   * Get stratified metrics
   */
  getStratifiedMetrics(biomarker: string): StratifiedMetrics {
    return {
      overall: this.getMetrics(biomarker),
      byDevice: this.getMetricsByCategory(biomarker, 'device'),
      bySkinTone: this.getMetricsByCategory(biomarker, 'skinTone'),
      byLighting: this.getMetricsByCategory(biomarker, 'lighting'),
      byBMI: this.getMetricsByCategory(biomarker, 'bmi'),
      byEthnicity: this.getMetricsByCategory(biomarker, 'ethnicity'),
      byAge: this.getMetricsByCategory(biomarker, 'age'),
    };
  }

  /**
   * Get metrics by category
   */
  private getMetricsByCategory(
    biomarker: string,
    category: 'device' | 'skinTone' | 'lighting' | 'bmi' | 'ethnicity' | 'age'
  ): Record<string, ValidationMetrics> {
    const result: Record<string, ValidationMetrics> = {};
    
    const samples = this.samples.filter(s => s.biomarker === biomarker);
    
    // Group by category
    const groups: Record<string, ValidationSample[]> = {};
    
    samples.forEach(sample => {
      let key: string;
      
      switch (category) {
        case 'device':
          key = sample.device;
          break;
        case 'skinTone':
          key = `Fitzpatrick ${sample.fitzpatrickType}`;
          break;
        case 'lighting':
          key = sample.lqi < 0.5 ? 'Poor' : sample.lqi < 0.7 ? 'Fair' : 'Good';
          break;
        case 'bmi':
          key = sample.bmi < 18.5 ? 'Underweight' : sample.bmi < 25 ? 'Normal' : sample.bmi < 30 ? 'Overweight' : 'Obese';
          break;
        case 'ethnicity':
          key = sample.ethnicity;
          break;
        case 'age':
          key = sample.age < 30 ? '<30' : sample.age < 50 ? '30-50' : sample.age < 65 ? '50-65' : '65+';
          break;
      }
      
      if (!groups[key]) groups[key] = [];
      groups[key].push(sample);
    });

    // Calculate metrics for each group
    Object.entries(groups).forEach(([key, groupSamples]) => {
      const predicted = groupSamples.map(s => s.predicted);
      const actual = groupSamples.map(s => s.goldStandard);
      
      result[key] = {
        biomarker,
        rmse: this.calculateRMSE(predicted, actual),
        mae: this.calculateMAE(predicted, actual),
        r2: this.calculateR2(predicted, actual),
        bias: this.calculateBias(predicted, actual),
        sampleSize: groupSamples.length,
      };
    });

    return result;
  }

  /**
   * Check for fairness issues (ΔR² < 0.1, ΔMAE < 10%)
   */
  checkFairness(biomarker: string): { fair: boolean; issues: string[] } {
    const stratified = this.getStratifiedMetrics(biomarker);
    const issues: string[] = [];
    
    const overallR2 = stratified.overall.r2;
    const overallMAE = stratified.overall.mae;

    // Check skin tone fairness
    Object.entries(stratified.bySkinTone).forEach(([skinTone, metrics]) => {
      const deltaR2 = Math.abs(metrics.r2 - overallR2);
      const deltaMAE = Math.abs((metrics.mae - overallMAE) / overallMAE);
      
      if (deltaR2 > 0.1) {
        issues.push(`${skinTone}: ΔR² = ${deltaR2.toFixed(3)} (exceeds 0.1)`);
      }
      if (deltaMAE > 0.1) {
        issues.push(`${skinTone}: ΔMAE = ${(deltaMAE * 100).toFixed(1)}% (exceeds 10%)`);
      }
    });

    return {
      fair: issues.length === 0,
      issues,
    };
  }
}
