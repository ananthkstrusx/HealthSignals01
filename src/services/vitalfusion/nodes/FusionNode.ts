/**
 * Fusion Node - Signal-Driven, Circadian-Aware
 * Fuses all biomarker estimates with weighted combination
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult, 
  CircadianDampening,
  clamp 
} from './NodeEngine';
import { 
  computeSignalConfidence,
  applyCircadianDampening 
} from './SignalConfidenceCalculator';

export interface FusionInput {
  // Core vitals
  hr: { value: number; confidence: number };
  hrv: { rmssd: number; lfHf: number; confidence: number };
  rr: { value: number; confidence: number };
  spo2: { value: number; confidence: number };
  
  // Blood pressure
  sbp: { value: number; confidence: number };
  dbp: { value: number; confidence: number };
  
  // Facial biomarkers
  hemoglobin: { value: number; confidence: number };
  bilirubin: { value: number; confidence: number };
  cholesterol: { value: number; confidence: number };
  
  // Metabolic
  glucose: { value: number; confidence: number };
  hbA1c: { value: number; confidence: number };
  
  // Cognitive
  fatigue: { value: number; confidence: number };
  attention: { value: number; confidence: number };
  stressCognitiveLoad: { value: number; confidence: number };
  
  // Temperature
  coreTemperature: { value: number; confidence: number };
  
  // Electrolytes
  hydrationIndex: { value: number; confidence: number };
  sodium: { value: number; confidence: number };
  potassium: { value: number; confidence: number };
  
  // Renal
  creatinineRisk: { value: number; confidence: number };
  
  // Inflammation
  inflammationProxy: { value: number; confidence: number };
  crpEstimate: { value: number; confidence: number };
  
  // Circadian
  circadianStabilityIndex?: { value: number; confidence: number };
  dampingFactors?: CircadianDampening;
  
  // Global signal quality
  sqiGlobal: number;
}

export interface FusedFeature {
  value: number;
  weight: number;
  rawConfidence: number;
  adjustedConfidence: number;
  circadianAdjusted: boolean;
}

export interface FusionOutput {
  fusedVector: Record<string, FusedFeature>;
  overallSignalQuality: number;
  circadianAdjusted: boolean;
  featureCategories: {
    vitals: { avgConfidence: number; features: string[] };
    metabolic: { avgConfidence: number; features: string[] };
    cognitive: { avgConfidence: number; features: string[] };
    electrolyte: { avgConfidence: number; features: string[] };
    inflammatory: { avgConfidence: number; features: string[] };
  };
}

export class FusionNode implements ProcessingNode<FusionInput, FusionOutput> {
  name = 'FusionNode';
  version = '2.0.0';

  // Feature category assignments
  private readonly featureCategories = {
    vitals: ['hr', 'hrv', 'rr', 'spo2', 'sbp', 'dbp', 'coreTemperature'],
    metabolic: ['hemoglobin', 'bilirubin', 'cholesterol', 'glucose', 'hbA1c'],
    cognitive: ['fatigue', 'attention', 'stressCognitiveLoad'],
    electrolyte: ['hydrationIndex', 'sodium', 'potassium', 'creatinineRisk'],
    inflammatory: ['inflammationProxy', 'crpEstimate'],
  };

  // Circadian type mappings
  private readonly circadianTypes: Record<string, 'stress' | 'cognitive' | 'cardiometabolic' | 'other'> = {
    fatigue: 'cognitive',
    attention: 'cognitive',
    stressCognitiveLoad: 'stress',
    sbp: 'cardiometabolic',
    dbp: 'cardiometabolic',
    glucose: 'cardiometabolic',
    hbA1c: 'cardiometabolic',
    cholesterol: 'cardiometabolic',
  };

  async process(input: FusionInput, context: NodeContext): Promise<NodeResult<FusionOutput>> {
    const startTime = performance.now();
    
    const hasCircadian = !!input.dampingFactors;
    const dampingFactors = input.dampingFactors || { stress: 1, cognitive: 1, cardiometabolic: 1 };
    
    // Process all features
    const fusedVector: Record<string, FusedFeature> = {};
    
    // Process each feature with circadian-aware weighting
    fusedVector.hr = this.fuseFeature('hr', input.hr, dampingFactors, hasCircadian);
    fusedVector.hrv_rmssd = this.fuseFeature('hrv', { value: input.hrv.rmssd, confidence: input.hrv.confidence }, dampingFactors, hasCircadian);
    fusedVector.hrv_lfHf = this.fuseFeature('hrv', { value: input.hrv.lfHf, confidence: input.hrv.confidence }, dampingFactors, hasCircadian);
    fusedVector.rr = this.fuseFeature('rr', input.rr, dampingFactors, hasCircadian);
    fusedVector.spo2 = this.fuseFeature('spo2', input.spo2, dampingFactors, hasCircadian);
    
    fusedVector.sbp = this.fuseFeature('sbp', input.sbp, dampingFactors, hasCircadian);
    fusedVector.dbp = this.fuseFeature('dbp', input.dbp, dampingFactors, hasCircadian);
    
    fusedVector.hemoglobin = this.fuseFeature('hemoglobin', input.hemoglobin, dampingFactors, hasCircadian);
    fusedVector.bilirubin = this.fuseFeature('bilirubin', input.bilirubin, dampingFactors, hasCircadian);
    fusedVector.cholesterol = this.fuseFeature('cholesterol', input.cholesterol, dampingFactors, hasCircadian);
    
    fusedVector.glucose = this.fuseFeature('glucose', input.glucose, dampingFactors, hasCircadian);
    fusedVector.hbA1c = this.fuseFeature('hbA1c', input.hbA1c, dampingFactors, hasCircadian);
    
    fusedVector.fatigue = this.fuseFeature('fatigue', input.fatigue, dampingFactors, hasCircadian);
    fusedVector.attention = this.fuseFeature('attention', input.attention, dampingFactors, hasCircadian);
    fusedVector.stressCognitiveLoad = this.fuseFeature('stressCognitiveLoad', input.stressCognitiveLoad, dampingFactors, hasCircadian);
    
    fusedVector.coreTemperature = this.fuseFeature('coreTemperature', input.coreTemperature, dampingFactors, hasCircadian);
    
    fusedVector.hydrationIndex = this.fuseFeature('hydrationIndex', input.hydrationIndex, dampingFactors, hasCircadian);
    fusedVector.sodium = this.fuseFeature('sodium', input.sodium, dampingFactors, hasCircadian);
    fusedVector.potassium = this.fuseFeature('potassium', input.potassium, dampingFactors, hasCircadian);
    fusedVector.creatinineRisk = this.fuseFeature('creatinineRisk', input.creatinineRisk, dampingFactors, hasCircadian);
    
    fusedVector.inflammationProxy = this.fuseFeature('inflammationProxy', input.inflammationProxy, dampingFactors, hasCircadian);
    fusedVector.crpEstimate = this.fuseFeature('crpEstimate', input.crpEstimate, dampingFactors, hasCircadian);
    
    // Compute category summaries
    const featureCategories = this.computeCategorySummaries(fusedVector);
    
    // Compute overall signal quality
    const weights = Object.values(fusedVector).map(f => f.weight);
    const overallSignalQuality = weights.reduce((a, b) => a + b, 0) / weights.length;
    
    // Compute overall confidence
    const avgConfidence = Object.values(fusedVector)
      .reduce((sum, f) => sum + f.adjustedConfidence, 0) / Object.keys(fusedVector).length;
    
    const processingTimeMs = performance.now() - startTime;
    
    return {
      data: {
        fusedVector,
        overallSignalQuality,
        circadianAdjusted: hasCircadian,
        featureCategories,
      },
      confidence: avgConfidence,
      uncertainty: 1 - avgConfidence,
      metadata: {
        processingTimeMs,
        signalQuality: input.sqiGlobal,
        suppressed: false,
      },
    };
  }

  getRequiredInputs(): string[] {
    return ['hr', 'hrv', 'rr', 'spo2', 'sbp', 'dbp', 'sqiGlobal'];
  }

  getConfidenceThreshold(): number {
    return 0.3; // Fusion always produces output
  }

  private fuseFeature(
    featureName: string,
    feature: { value: number; confidence: number },
    dampingFactors: CircadianDampening,
    hasCircadian: boolean
  ): FusedFeature {
    const circadianType = this.circadianTypes[featureName] || 'other';
    
    // Compute weight from confidence and temporal stability
    const baseWeight = feature.confidence;
    
    // Apply circadian dampening
    let adjustedConfidence = feature.confidence;
    let circadianAdjusted = false;
    
    if (hasCircadian && circadianType !== 'other') {
      adjustedConfidence = applyCircadianDampening(
        feature.confidence,
        circadianType,
        dampingFactors
      );
      circadianAdjusted = adjustedConfidence !== feature.confidence;
    }
    
    // Final weight incorporates circadian adjustment
    const weight = adjustedConfidence;
    
    return {
      value: feature.value,
      weight,
      rawConfidence: feature.confidence,
      adjustedConfidence,
      circadianAdjusted,
    };
  }

  private computeCategorySummaries(fusedVector: Record<string, FusedFeature>): FusionOutput['featureCategories'] {
    const computeCategory = (features: string[]): { avgConfidence: number; features: string[] } => {
      const validFeatures = features.filter(f => {
        const key = f === 'hrv' ? 'hrv_rmssd' : f;
        return fusedVector[key] !== undefined;
      });
      
      if (validFeatures.length === 0) {
        return { avgConfidence: 0, features: [] };
      }
      
      const avgConfidence = validFeatures.reduce((sum, f) => {
        const key = f === 'hrv' ? 'hrv_rmssd' : f;
        return sum + (fusedVector[key]?.adjustedConfidence || 0);
      }, 0) / validFeatures.length;
      
      return { avgConfidence, features: validFeatures };
    };
    
    return {
      vitals: computeCategory(this.featureCategories.vitals),
      metabolic: computeCategory(this.featureCategories.metabolic),
      cognitive: computeCategory(this.featureCategories.cognitive),
      electrolyte: computeCategory(this.featureCategories.electrolyte),
      inflammatory: computeCategory(this.featureCategories.inflammatory),
    };
  }
}
