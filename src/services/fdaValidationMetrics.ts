import { calculateBlandAltmanMetrics } from '@/utils/blandAltmanCalculations';
import { SyntheticPatientData, ValidationMetrics, FDAValidationReport, FDA_THRESHOLDS } from './fdaSyntheticDataGenerator';

export class FDAValidationCalculator {
  
  private extractNumericValues(data: SyntheticPatientData[], field: 'deviceReading' | 'referenceValue'): number[] {
    return data.map(patient => {
      const value = patient[field];
      if (typeof value === 'number') {
        return value;
      } else if (typeof value === 'object' && 'systolic' in value) {
        // For blood pressure, use systolic as primary metric
        return value.systolic;
      }
      return 0;
    });
  }

  private calculateBasicMetrics(deviceValues: number[], referenceValues: number[]): Omit<ValidationMetrics, 'demographicBreakdown'> {
    if (deviceValues.length !== referenceValues.length || deviceValues.length === 0) {
      throw new Error('Device and reference arrays must have equal non-zero length');
    }

    const n = deviceValues.length;
    const differences = deviceValues.map((dev, i) => dev - referenceValues[i]);
    
    // Calculate bias (mean difference)
    const bias = differences.reduce((sum, diff) => sum + diff, 0) / n;
    
    // Calculate standard deviation
    const variance = differences.reduce((sum, diff) => sum + Math.pow(diff - bias, 2), 0) / (n - 1);
    const standardDeviation = Math.sqrt(variance);
    
    // Calculate correlation and regression
    const devMean = deviceValues.reduce((sum, val) => sum + val, 0) / n;
    const refMean = referenceValues.reduce((sum, val) => sum + val, 0) / n;
    
    const numerator = deviceValues.reduce((sum, dev, i) => 
      sum + (dev - devMean) * (referenceValues[i] - refMean), 0);
    const devSS = deviceValues.reduce((sum, dev) => sum + Math.pow(dev - devMean, 2), 0);
    const refSS = referenceValues.reduce((sum, ref) => sum + Math.pow(ref - refMean, 2), 0);
    
    const correlationCoefficient = numerator / Math.sqrt(devSS * refSS);
    const rSquared = Math.pow(correlationCoefficient, 2);
    const slope = numerator / refSS;
    const intercept = devMean - slope * refMean;
    
    // Limits of agreement
    const limitOfAgreement = {
      upper: bias + 1.96 * standardDeviation,
      lower: bias - 1.96 * standardDeviation
    };
    
    return {
      bias,
      standardDeviation,
      correlationCoefficient,
      rSquared,
      slope,
      intercept,
      withinThresholdPercentage: 0, // Will be calculated per biomarker
      sensitivity: 0, // Will be calculated per biomarker
      specificity: 0, // Will be calculated per biomarker
      limitOfAgreement
    };
  }

  private calculateClinicalMetrics(
    deviceValues: number[], 
    referenceValues: number[], 
    threshold: number
  ): { sensitivity: number; specificity: number; withinThresholdPercentage: number } {
    const n = deviceValues.length;
    let truePositive = 0, falsePositive = 0, trueNegative = 0, falseNegative = 0;
    let withinThreshold = 0;
    
    for (let i = 0; i < n; i++) {
      const devicePositive = deviceValues[i] >= threshold;
      const referencePositive = referenceValues[i] >= threshold;
      
      if (devicePositive && referencePositive) truePositive++;
      else if (devicePositive && !referencePositive) falsePositive++;
      else if (!devicePositive && !referencePositive) trueNegative++;
      else if (!devicePositive && referencePositive) falseNegative++;
      
      // Check if within acceptable error threshold (biomarker-specific)
      const error = Math.abs(deviceValues[i] - referenceValues[i]);
      if (error <= this.getAcceptableError(referenceValues[i], 'general')) {
        withinThreshold++;
      }
    }
    
    const sensitivity = truePositive / (truePositive + falseNegative) * 100;
    const specificity = trueNegative / (trueNegative + falsePositive) * 100;
    const withinThresholdPercentage = (withinThreshold / n) * 100;
    
    return { sensitivity, specificity, withinThresholdPercentage };
  }

  private getAcceptableError(referenceValue: number, biomarkerType: string): number {
    switch (biomarkerType) {
      case 'bloodPressure':
        return FDA_THRESHOLDS.bloodPressure.meanErrorThreshold;
      case 'hba1c':
        return FDA_THRESHOLDS.hba1c.biasThreshold;
      case 'hemoglobin':
        return FDA_THRESHOLDS.hemoglobin.pocBiasThreshold;
      case 'cholesterol':
        return referenceValue * (FDA_THRESHOLDS.cholesterol.biasThreshold / 100);
      default:
        return referenceValue * 0.05; // 5% default
    }
  }

  private stratifyDataByDemographic(
    data: SyntheticPatientData[], 
    demographic: keyof SyntheticPatientData
  ): Record<string, SyntheticPatientData[]> {
    const stratified: Record<string, SyntheticPatientData[]> = {};
    
    data.forEach(patient => {
      const key = String(patient[demographic]);
      if (!stratified[key]) {
        stratified[key] = [];
      }
      stratified[key].push(patient);
    });
    
    return stratified;
  }

  private calculateStratifiedMetrics(
    data: SyntheticPatientData[], 
    biomarkerType: string
  ): { byAge: Record<string, ValidationMetrics>; bySex: Record<string, ValidationMetrics>; byEthnicity: Record<string, ValidationMetrics>; bySkinTone: Record<string, ValidationMetrics>; byComorbidity: Record<string, ValidationMetrics>; } {
    const demographics = ['age', 'sex', 'ethnicity', 'skinTone'] as const;
    const result: { byAge: Record<string, ValidationMetrics>; bySex: Record<string, ValidationMetrics>; byEthnicity: Record<string, ValidationMetrics>; bySkinTone: Record<string, ValidationMetrics>; byComorbidity: Record<string, ValidationMetrics>; } = {
      byAge: {},
      bySex: {},
      byEthnicity: {},
      bySkinTone: {},
      byComorbidity: {}
    };
    
    demographics.forEach(demo => {
      const stratified = this.stratifyDataByDemographic(data, demo);
      const resultKey = `by${demo.charAt(0).toUpperCase()}${demo.slice(1)}` as keyof typeof result;
      
      Object.entries(stratified).forEach(([key, subData]) => {
        if (subData.length >= 10) { // Minimum sample size
          const deviceValues = this.extractNumericValues(subData, 'deviceReading');
          const referenceValues = this.extractNumericValues(subData, 'referenceValue');
          
          const basicMetrics = this.calculateBasicMetrics(deviceValues, referenceValues);
          const clinicalThreshold = this.getClinicalThreshold(biomarkerType);
          const clinicalMetrics = this.calculateClinicalMetrics(deviceValues, referenceValues, clinicalThreshold);
          
          result[resultKey][key] = {
            ...basicMetrics,
            ...clinicalMetrics,
            demographicBreakdown: {}
          };
        }
      });
    });
    
    // Add comorbidity stratification
    const comorbidityStrata: Record<string, SyntheticPatientData[]> = {};
    data.forEach(patient => {
      const key = patient.comorbidities.length > 0 ? patient.comorbidities[0] : 'None';
      if (!comorbidityStrata[key]) {
        comorbidityStrata[key] = [];
      }
      comorbidityStrata[key].push(patient);
    });
    
    Object.entries(comorbidityStrata).forEach(([key, subData]) => {
      if (subData.length >= 10) {
        const deviceValues = this.extractNumericValues(subData, 'deviceReading');
        const referenceValues = this.extractNumericValues(subData, 'referenceValue');
        
        const basicMetrics = this.calculateBasicMetrics(deviceValues, referenceValues);
        const clinicalThreshold = this.getClinicalThreshold(biomarkerType);
        const clinicalMetrics = this.calculateClinicalMetrics(deviceValues, referenceValues, clinicalThreshold);
        
        result.byComorbidity[key] = {
          ...basicMetrics,
          ...clinicalMetrics,
          demographicBreakdown: {}
        };
      }
    });
    
    return result;
  }

  private getClinicalThreshold(biomarkerType: string): number {
    switch (biomarkerType) {
      case 'bloodPressure':
        return 140; // Systolic hypertension threshold
      case 'hba1c':
        return 6.5; // Diabetes diagnosis threshold
      case 'hemoglobin':
        return 12; // Anemia threshold (female)
      case 'cholesterol':
        return 200; // High cholesterol threshold
      default:
        return 0;
    }
  }

  private assessFDACompliance(metrics: ValidationMetrics, biomarkerType: string): {
    meetsThresholds: boolean;
    performanceGrade: 'A' | 'B' | 'C' | 'F';
    complianceScore: number;
  } {
    let score = 0;
    let maxScore = 0;
    
    switch (biomarkerType) {
      case 'bloodPressure':
        maxScore = 4;
        if (Math.abs(metrics.bias) <= FDA_THRESHOLDS.bloodPressure.meanErrorThreshold) score++;
        if (metrics.standardDeviation <= FDA_THRESHOLDS.bloodPressure.sdThreshold) score++;
        if (metrics.sensitivity >= 85) score++;
        if (metrics.specificity >= 85) score++;
        break;
        
      case 'hba1c':
        maxScore = 4;
        const cv = (metrics.standardDeviation / Math.abs(metrics.bias || 1)) * 100;
        if (cv <= FDA_THRESHOLDS.hba1c.cvThreshold) score++;
        if (Math.abs(metrics.bias) <= FDA_THRESHOLDS.hba1c.biasThreshold) score++;
        if (metrics.sensitivity >= FDA_THRESHOLDS.hba1c.sensitivityThreshold) score++;
        if (metrics.specificity >= FDA_THRESHOLDS.hba1c.specificityThreshold) score++;
        break;
        
      case 'hemoglobin':
        maxScore = 3;
        if (Math.abs(metrics.bias) <= FDA_THRESHOLDS.hemoglobin.pocBiasThreshold) score++;
        if (metrics.withinThresholdPercentage >= FDA_THRESHOLDS.hemoglobin.anemiaAgreementThreshold) score++;
        if (metrics.correlationCoefficient >= 0.95) score++;
        break;
        
      case 'cholesterol':
        maxScore = 3;
        const cholCV = (metrics.standardDeviation / Math.abs(metrics.bias || 1)) * 100;
        if (cholCV <= FDA_THRESHOLDS.cholesterol.cvThreshold) score++;
        if (Math.abs(metrics.bias) <= FDA_THRESHOLDS.cholesterol.biasThreshold) score++;
        if (metrics.withinThresholdPercentage >= FDA_THRESHOLDS.cholesterol.concordanceThreshold) score++;
        break;
    }
    
    const complianceScore = (score / maxScore) * 100;
    const meetsThresholds = score === maxScore;
    
    let performanceGrade: 'A' | 'B' | 'C' | 'F';
    if (complianceScore >= 90) performanceGrade = 'A';
    else if (complianceScore >= 80) performanceGrade = 'B';
    else if (complianceScore >= 70) performanceGrade = 'C';
    else performanceGrade = 'F';
    
    return { meetsThresholds, performanceGrade, complianceScore };
  }

  calculateValidationReport(
    data: SyntheticPatientData[], 
    biomarkerType: string
  ): FDAValidationReport {
    const deviceValues = this.extractNumericValues(data, 'deviceReading');
    const referenceValues = this.extractNumericValues(data, 'referenceValue');
    
    // Calculate overall metrics
    const basicMetrics = this.calculateBasicMetrics(deviceValues, referenceValues);
    const clinicalThreshold = this.getClinicalThreshold(biomarkerType);
    const clinicalMetrics = this.calculateClinicalMetrics(deviceValues, referenceValues, clinicalThreshold);
    
    const overallMetrics: ValidationMetrics = {
      ...basicMetrics,
      ...clinicalMetrics,
      demographicBreakdown: {}
    };
    
    // Calculate stratified metrics
    const stratifiedMetrics = this.calculateStratifiedMetrics(data, biomarkerType);
    
    // Calculate clinical threshold metrics
    const normalData = data.filter(p => {
      const val = typeof p.referenceValue === 'number' ? p.referenceValue : 
                   typeof p.referenceValue === 'object' && 'systolic' in p.referenceValue ? p.referenceValue.systolic : 0;
      return val < clinicalThreshold;
    });
    
    const borderlineData = data.filter(p => {
      const val = typeof p.referenceValue === 'number' ? p.referenceValue : 
                   typeof p.referenceValue === 'object' && 'systolic' in p.referenceValue ? p.referenceValue.systolic : 0;
      return val >= clinicalThreshold && val < clinicalThreshold * 1.2;
    });
    
    const pathologicalData = data.filter(p => {
      const val = typeof p.referenceValue === 'number' ? p.referenceValue : 
                   typeof p.referenceValue === 'object' && 'systolic' in p.referenceValue ? p.referenceValue.systolic : 0;
      return val >= clinicalThreshold * 1.2;
    });
    
    const clinicalThresholds = {
      normal: this.calculateMetricsForSubset(normalData, biomarkerType),
      borderline: this.calculateMetricsForSubset(borderlineData, biomarkerType),
      pathological: this.calculateMetricsForSubset(pathologicalData, biomarkerType)
    };
    
    // FDA compliance assessment
    const fdaCompliance = this.assessFDACompliance(overallMetrics, biomarkerType);
    
    return {
      biomarker: biomarkerType,
      totalSubjects: data.length,
      fdaCompliance,
      overallMetrics,
      stratifiedMetrics,
      clinicalThresholds,
      rawData: data
    };
  }

  private calculateMetricsForSubset(data: SyntheticPatientData[], biomarkerType: string): ValidationMetrics {
    if (data.length < 5) {
      // Return default metrics for small samples
      return {
        bias: 0,
        standardDeviation: 0,
        correlationCoefficient: 0,
        rSquared: 0,
        slope: 0,
        intercept: 0,
        withinThresholdPercentage: 0,
        sensitivity: 0,
        specificity: 0,
        limitOfAgreement: { upper: 0, lower: 0 },
        demographicBreakdown: {}
      };
    }
    
    const deviceValues = this.extractNumericValues(data, 'deviceReading');
    const referenceValues = this.extractNumericValues(data, 'referenceValue');
    
    const basicMetrics = this.calculateBasicMetrics(deviceValues, referenceValues);
    const clinicalThreshold = this.getClinicalThreshold(biomarkerType);
    const clinicalMetrics = this.calculateClinicalMetrics(deviceValues, referenceValues, clinicalThreshold);
    
    return {
      ...basicMetrics,
      ...clinicalMetrics,
      demographicBreakdown: {}
    };
  }

  generateComprehensiveReport(datasets: Record<string, SyntheticPatientData[]>): Record<string, FDAValidationReport> {
    const reports: Record<string, FDAValidationReport> = {};
    
    Object.entries(datasets).forEach(([biomarkerType, data]) => {
      reports[biomarkerType] = this.calculateValidationReport(data, biomarkerType);
    });
    
    return reports;
  }
}

export const fdaValidationCalculator = new FDAValidationCalculator();