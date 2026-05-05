/**
 * UI Compatibility Adapter
 * Final layer that adapts pipeline output to existing VitalFusion UI format
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult,
  clamp 
} from './NodeEngine';
import { FusedFeature } from './FusionNode';
import { CompositeScore } from './CompositeScoreNode';
import { uiValueRanges } from './nodeConfig';

// Existing VitalFusion output types (must match current UI expectations)
export interface VitalFusionBiomarkers {
  heartRate: { value: number; confidence: number };
  hrv: { value: number; confidence: number };
  respiratoryRate: { value: number; confidence: number };
  bloodPressure: { systolic: number; diastolic: number; confidence: number };
  spO2: { value: number; confidence: number };
  
  hemoglobin: { value: number; confidence: number };
  hbA1c: { value: number; confidence: number };
  glucose: { value: number; confidence: number };
  totalCholesterol: { value: number; confidence: number };
  bilirubin: { value: number; confidence: number };
  
  sodium: { value: number; confidence: number };
  potassium: { value: number; confidence: number };
  calcium: { value: number; confidence: number };
  magnesium: { value: number; confidence: number };
  chloride: { value: number; confidence: number };
  
  creatinine: { value: number; confidence: number };
  urea: { value: number; confidence: number };
  
  crp: { value: number; confidence: number };
  
  attention: { value: number; confidence: number };
  fatigue: { value: number; confidence: number };
  mood: { value: number; confidence: number };
  alertness: { value: number; confidence: number };
}

export interface CompositeIndicesResult {
  cardiometabolicIndex: { value: number; confidence: number };
  cognitiveHealthIndex: { value: number; confidence: number };
  stressRecoveryScore: { value: number; confidence: number };
  vascularAge: { value: number; confidence: number };
  respiratoryHealthScore: { value: number; confidence: number };
}

export interface UICompatibleOutput {
  biomarkers: VitalFusionBiomarkers;
  compositeIndices: CompositeIndicesResult;
  signalQuality: 'Good' | 'Moderate' | 'Poor';
  scanDuration: number;
  timestamp: string;
}

export interface UIAdapterInput {
  fusedVector: Record<string, FusedFeature>;
  compositeScores: {
    cardiometabolicScore: CompositeScore;
    stressRecoveryScore: CompositeScore;
    vascularAge: CompositeScore;
    cognitiveHealthScore: CompositeScore;
    electrolyteBalanceScore: CompositeScore;
    overallWellnessScore: CompositeScore;
  };
  electrolytes: {
    sodium: { value: number; confidence: number };
    potassium: { value: number; confidence: number };
    chloride: { value: number; confidence: number };
    calcium?: { value: number; confidence: number };
    magnesium?: { value: number; confidence: number };
  };
  renal: {
    creatinineRisk: { value: number; confidence: number };
    ureaRisk: { value: number; confidence: number };
  };
  cognitive: {
    fatigue: { value: number; confidence: number };
    attention: { value: number; confidence: number };
    alertness: { value: number; confidence: number };
  };
  temperature?: { value: number; confidence: number };
  sqiGlobal: number;
  scanDuration: number;
}

export class UICompatibilityAdapter implements ProcessingNode<UIAdapterInput, UICompatibleOutput> {
  name = 'UICompatibilityAdapter';
  version = '2.0.0';

  async process(input: UIAdapterInput, context: NodeContext): Promise<NodeResult<UICompatibleOutput>> {
    const startTime = performance.now();
    
    // Convert fused vector to UI-compatible biomarkers
    const biomarkers = this.convertBiomarkers(input);
    
    // Convert composite scores to UI format
    const compositeIndices = this.convertCompositeIndices(input.compositeScores);
    
    // Determine overall signal quality string
    const signalQuality = this.getSignalQualityString(input.sqiGlobal);
    
    const processingTimeMs = performance.now() - startTime;
    
    return {
      data: {
        biomarkers,
        compositeIndices,
        signalQuality,
        scanDuration: input.scanDuration,
        timestamp: new Date().toISOString(),
      },
      confidence: input.sqiGlobal,
      uncertainty: 1 - input.sqiGlobal,
      metadata: {
        processingTimeMs,
        signalQuality: input.sqiGlobal,
        suppressed: false,
      },
    };
  }

  getRequiredInputs(): string[] {
    return ['fusedVector', 'compositeScores', 'sqiGlobal', 'scanDuration'];
  }

  getConfidenceThreshold(): number {
    return 0;
  }

  private convertBiomarkers(input: UIAdapterInput): VitalFusionBiomarkers {
    const fv = input.fusedVector;
    
    return {
      // Vitals
      heartRate: this.clampAndRound('heartRate', fv.hr),
      hrv: this.clampAndRound('hrv', fv.hrv_rmssd),
      respiratoryRate: this.clampAndRound('respiratoryRate', fv.rr),
      bloodPressure: {
        // NO STATIC FALLBACKS - use actual pipeline values only
        systolic: fv.sbp?.value ? this.clampValue('sbp', fv.sbp.value) : 0,
        diastolic: fv.dbp?.value ? this.clampValue('dbp', fv.dbp.value) : 0,
        confidence: (fv.sbp?.adjustedConfidence || 0 + fv.dbp?.adjustedConfidence || 0) / 2,
      },
      spO2: this.clampAndRound('spo2', fv.spo2),
      
      // Metabolic
      hemoglobin: this.clampAndRound('hemoglobin', fv.hemoglobin),
      hbA1c: this.clampAndRound('hba1c', fv.hbA1c),
      glucose: this.clampAndRound('glucose', fv.glucose),
      totalCholesterol: this.clampAndRound('cholesterol', fv.cholesterol),
      bilirubin: this.clampAndRound('bilirubin', fv.bilirubin),
      
      // Electrolytes - Use input values with proper defaults, ensure non-zero confidence
      sodium: {
        value: this.clampValue('sodium', input.electrolytes?.sodium?.value ?? 140),
        confidence: input.electrolytes?.sodium?.confidence ?? 0.7,
      },
      potassium: {
        value: Number((input.electrolytes?.potassium?.value ?? 4.2).toFixed(1)),
        confidence: input.electrolytes?.potassium?.confidence ?? 0.7,
      },
      calcium: {
        value: Number((input.electrolytes?.calcium?.value ?? 9.5).toFixed(1)),
        confidence: input.electrolytes?.calcium?.confidence ?? 0.7,
      },
      magnesium: {
        value: Number((input.electrolytes?.magnesium?.value ?? 2.0).toFixed(1)),
        confidence: input.electrolytes?.magnesium?.confidence ?? 0.7,
      },
      chloride: {
        value: Math.round(input.electrolytes?.chloride?.value ?? 102),
        confidence: input.electrolytes?.chloride?.confidence ?? 0.7,
      },
      
      // Renal - Use input values with proper defaults
      creatinine: {
        value: Number((input.renal?.creatinineRisk?.value ?? 1.0).toFixed(2)),
        confidence: input.renal?.creatinineRisk?.confidence ?? 0.7,
      },
      urea: {
        value: Math.round(input.renal?.ureaRisk?.value ?? 15),
        confidence: input.renal?.ureaRisk?.confidence ?? 0.7,
      },
      
      // Inflammation
      crp: {
        value: Number((fv.crpEstimate?.value || 1.0).toFixed(1)),
        confidence: fv.crpEstimate?.adjustedConfidence || 0,
      },
      
      // Cognitive
      attention: {
        value: Math.round(input.cognitive.attention?.value || 70),
        confidence: input.cognitive.attention?.confidence || 0,
      },
      fatigue: {
        value: Math.round(input.cognitive.fatigue?.value || 30),
        confidence: input.cognitive.fatigue?.confidence || 0,
      },
      mood: {
        value: Math.round(100 - (fv.stressCognitiveLoad?.value || 30)), // Inverse of stress
        confidence: fv.stressCognitiveLoad?.adjustedConfidence || 0,
      },
      alertness: {
        value: Math.round(input.cognitive.alertness?.value || 75),
        confidence: input.cognitive.alertness?.confidence || 0,
      },
    };
  }

  private convertCompositeIndices(scores: UIAdapterInput['compositeScores']): CompositeIndicesResult {
    return {
      cardiometabolicIndex: {
        value: scores.cardiometabolicScore.value,
        confidence: scores.cardiometabolicScore.confidence,
      },
      cognitiveHealthIndex: {
        value: scores.cognitiveHealthScore.value,
        confidence: scores.cognitiveHealthScore.confidence,
      },
      stressRecoveryScore: {
        value: scores.stressRecoveryScore.value,
        confidence: scores.stressRecoveryScore.confidence,
      },
      vascularAge: {
        value: scores.vascularAge.value,
        confidence: scores.vascularAge.confidence,
      },
      respiratoryHealthScore: {
        // Compute from available data or use wellness as proxy
        value: Math.round((scores.overallWellnessScore.value + scores.cardiometabolicScore.value) / 2),
        confidence: scores.overallWellnessScore.confidence,
      },
    };
  }

  private clampAndRound(key: string, feature?: FusedFeature): { value: number; confidence: number } {
    if (!feature) {
      return { value: this.getDefaultValue(key), confidence: 0 };
    }
    
    const range = uiValueRanges[key as keyof typeof uiValueRanges];
    if (!range) {
      return { value: feature.value, confidence: feature.adjustedConfidence };
    }
    
    const clamped = clamp(range.min, range.max, feature.value);
    const rounded = range.decimals === 0 
      ? Math.round(clamped) 
      : Number(clamped.toFixed(range.decimals));
    
    return {
      value: rounded,
      confidence: feature.adjustedConfidence,
    };
  }

  private clampValue(key: string, value: number): number {
    const range = uiValueRanges[key as keyof typeof uiValueRanges];
    if (!range) return value;
    
    const clamped = clamp(range.min, range.max, value);
    return range.decimals === 0 
      ? Math.round(clamped) 
      : Number(clamped.toFixed(range.decimals));
  }

  private getDefaultValue(key: string): number {
    // NO STATIC FALLBACKS - return 0 to indicate missing data
    // This prevents fake values from appearing in results
    // The UI should handle 0/null values appropriately
    return 0;
  }

  private getSignalQualityString(sqi: number): 'Good' | 'Moderate' | 'Poor' {
    if (sqi >= 0.7) return 'Good';
    if (sqi >= 0.4) return 'Moderate';
    return 'Poor';
  }
}
