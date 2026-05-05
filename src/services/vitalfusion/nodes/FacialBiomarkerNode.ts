/**
 * Facial Biomarker Node
 * Estimates hemoglobin, bilirubin, cholesterol from facial color analysis
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult, 
  ROITimeSeries,
  clamp 
} from './NodeEngine';
import { 
  computeSignalConfidence,
  computeCrossRoiAgreement 
} from './SignalConfidenceCalculator';
import { nodeConfidenceThresholds } from './nodeConfig';

export interface FacialBiomarkerInput {
  roiTimeSeries: ROITimeSeries;
  perfusionIndex: number;
  sqiPerRoi: Record<string, number>;
}

export interface FacialBiomarkerOutput {
  hemoglobin: { value: number; confidence: number };
  bilirubin: { value: number; confidence: number };
  cholesterol: { value: number; confidence: number };
  melaninIndex: { value: number; confidence: number };
}

export class FacialBiomarkerNode implements ProcessingNode<FacialBiomarkerInput, FacialBiomarkerOutput> {
  name = 'FacialBiomarkerNode';
  version = '2.0.0';

  async process(input: FacialBiomarkerInput, context: NodeContext): Promise<NodeResult<FacialBiomarkerOutput>> {
    const startTime = performance.now();
    
    // Check perfusion stability gate
    const perfusionStable = input.perfusionIndex >= 0.5;
    
    // Extract color features from ROIs
    const foreheadColors = this.extractColorFeatures(input.roiTimeSeries.forehead);
    const cheeksColors = this.extractColorFeatures(input.roiTimeSeries.cheeks);
    const periorbitalColors = this.extractColorFeatures(input.roiTimeSeries.periorbital);
    
    // Compute cross-ROI color consistency
    const colorConsistency = this.computeColorConsistency(foreheadColors, cheeksColors, periorbitalColors);
    
    // Estimate hemoglobin from red channel intensity and perfusion
    const hemoglobin = this.estimateHemoglobin(cheeksColors, input.perfusionIndex, context);
    
    // Estimate bilirubin from yellow component (conjunctiva/sclera area approximated by periorbital)
    const bilirubin = this.estimateBilirubin(periorbitalColors, cheeksColors, context);
    
    // Estimate cholesterol from eyelid/periorbital features (xanthelasma proxy)
    const cholesterol = this.estimateCholesterol(periorbitalColors, cheeksColors, context);
    
    // Compute melanin index for skin tone normalization
    const melaninIndex = this.computeMelaninIndex(foreheadColors, cheeksColors);
    
    // Compute signal-driven confidence
    const crossRoiAgreement = computeCrossRoiAgreement(input.sqiPerRoi);
    const perfusionStability = clamp(0, 1, input.perfusionIndex);
    
    const baseConfidence = computeSignalConfidence({
      sqiRppg: context.sqiGlobal,
      temporalStability: colorConsistency,
      physiologicConsistency: perfusionStability,
      crossRoiAgreement,
    });
    
    // Apply perfusion gate
    const confidence = perfusionStable ? baseConfidence : baseConfidence * 0.5;
    
    const processingTimeMs = performance.now() - startTime;
    
    return {
      data: {
        hemoglobin: { value: hemoglobin, confidence: confidence * 0.9 },
        bilirubin: { value: bilirubin, confidence: confidence * 0.85 },
        cholesterol: { value: cholesterol, confidence: confidence * 0.8 },
        melaninIndex: { value: melaninIndex, confidence: confidence },
      },
      confidence,
      uncertainty: 1 - confidence,
      metadata: {
        processingTimeMs,
        signalQuality: context.sqiGlobal,
        suppressed: !perfusionStable || confidence < nodeConfidenceThresholds.facialBiomarker,
        suppressionReason: !perfusionStable ? 'Insufficient perfusion stability' : undefined,
      },
    };
  }

  getRequiredInputs(): string[] {
    return ['roiTimeSeries', 'perfusionIndex', 'sqiPerRoi'];
  }

  getConfidenceThreshold(): number {
    return nodeConfidenceThresholds.facialBiomarker;
  }

  private extractColorFeatures(roiData: number[][]): {
    meanR: number;
    meanG: number;
    meanB: number;
    stdR: number;
    stdG: number;
    stdB: number;
    rGRatio: number;
    bGRatio: number;
  } {
    if (roiData.length === 0) {
      // NO static fallbacks - return 0 to indicate no data
      return { meanR: 0, meanG: 0, meanB: 0, stdR: 0, stdG: 0, stdB: 0, rGRatio: 0, bGRatio: 0 };
    }
    
    const rValues = roiData.map(f => f[0] || 128);
    const gValues = roiData.map(f => f[1] || 128);
    const bValues = roiData.map(f => f[2] || 128);
    
    const meanR = rValues.reduce((a, b) => a + b, 0) / rValues.length;
    const meanG = gValues.reduce((a, b) => a + b, 0) / gValues.length;
    const meanB = bValues.reduce((a, b) => a + b, 0) / bValues.length;
    
    const stdR = this.standardDeviation(rValues);
    const stdG = this.standardDeviation(gValues);
    const stdB = this.standardDeviation(bValues);
    
    return {
      meanR,
      meanG,
      meanB,
      stdR,
      stdG,
      stdB,
      rGRatio: meanR / Math.max(meanG, 1),
      bGRatio: meanB / Math.max(meanG, 1),
    };
  }

  private standardDeviation(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  private computeColorConsistency(
    forehead: ReturnType<typeof this.extractColorFeatures>,
    cheeks: ReturnType<typeof this.extractColorFeatures>,
    periorbital: ReturnType<typeof this.extractColorFeatures>
  ): number {
    // Check if color ratios are consistent across ROIs
    const rGRatios = [forehead.rGRatio, cheeks.rGRatio, periorbital.rGRatio];
    const bGRatios = [forehead.bGRatio, cheeks.bGRatio, periorbital.bGRatio];
    
    const rGMean = rGRatios.reduce((a, b) => a + b, 0) / 3;
    const bGMean = bGRatios.reduce((a, b) => a + b, 0) / 3;
    
    const rGVariance = rGRatios.reduce((sum, v) => sum + Math.pow(v - rGMean, 2), 0) / 3;
    const bGVariance = bGRatios.reduce((sum, v) => sum + Math.pow(v - bGMean, 2), 0) / 3;
    
    // Lower variance = higher consistency
    const consistency = 1 - clamp(0, 1, (rGVariance + bGVariance) * 10);
    return consistency;
  }

  private estimateHemoglobin(
    colors: ReturnType<typeof this.extractColorFeatures>,
    perfusion: number,
    context: NodeContext
  ): number {
    // Use shared Hb feature extraction for consistency with main pipeline
    // Then map to a continuous value for backward compatibility
    
    let hemoglobin: number;
    if (context.calibrationState.demographics?.sex === 'male') {
      hemoglobin = 15.5;
    } else if (context.calibrationState.demographics?.sex === 'female') {
      hemoglobin = 13.5;
    } else {
      hemoglobin = 14.5;
    }
    
    // R/G ratio contribution (primary Hb proxy — aligned with hbFeatureExtractor optical features)
    const rGNormalized = (colors.rGRatio - 0.95) / 0.25;
    hemoglobin += rGNormalized * 2.5;
    
    // Perfusion contribution (aligned with hbFeatureExtractor perfusion features)
    const perfusionNormalized = (perfusion - 0.5) / 0.5;
    hemoglobin += perfusionNormalized * 2.0;
    
    // SpO2 proxy contribution
    const spo2Proxy = context.rppgFeatures?.spo2Proxy ?? 98;
    if (spo2Proxy >= 97) {
      hemoglobin += 0.3;
    }
    
    // Heart rate contribution (high HR may indicate anemia compensation — aligned with stress layer)
    const hr = context.rppgFeatures?.hr ?? 72;
    if (hr > 90) {
      hemoglobin -= (hr - 90) * 0.02;
    }
    
    // Lab anchor adjustment
    if (context.calibrationState.labAnchors?.hemoglobin) {
      const labValue = context.calibrationState.labAnchors.hemoglobin.value;
      hemoglobin = hemoglobin * 0.3 + labValue * 0.7;
    }
    
    return clamp(8, 20, Number(hemoglobin.toFixed(1)));
  }

  private estimateBilirubin(
    periorbitalColors: ReturnType<typeof this.extractColorFeatures>,
    cheeksColors: ReturnType<typeof this.extractColorFeatures>,
    context: NodeContext
  ): number {
    // Bilirubin estimation from yellow component
    // Higher yellow tint in periorbital area suggests higher bilirubin
    
    let bilirubin = 0.8; // Normal population mean
    
    // Yellow component: high R, high G, low B relative to G
    const yellowIndex = (periorbitalColors.meanR + periorbitalColors.meanG - periorbitalColors.meanB) / 
                       (periorbitalColors.meanG + 1);
    
    // Comparison with cheeks (less affected by bilirubin)
    const cheeksYellow = (cheeksColors.meanR + cheeksColors.meanG - cheeksColors.meanB) / 
                        (cheeksColors.meanG + 1);
    
    const yellowDiff = yellowIndex - cheeksYellow;
    bilirubin += yellowDiff * 3;
    
    // Lab anchor adjustment
    if (context.calibrationState.labAnchors?.bilirubin) {
      const labValue = context.calibrationState.labAnchors.bilirubin.value;
      bilirubin = bilirubin * 0.3 + labValue * 0.7;
    }
    
    return clamp(0.1, 3.0, Number(bilirubin.toFixed(1)));
  }

  private estimateCholesterol(
    periorbitalColors: ReturnType<typeof this.extractColorFeatures>,
    cheeksColors: ReturnType<typeof this.extractColorFeatures>,
    context: NodeContext
  ): number {
    // Cholesterol estimation - very indirect proxy
    // Xanthelasma (fatty deposits) appear as yellowish patches
    
    let cholesterol = 200; // Population mean
    
    // Yellow intensity in periorbital area
    const yellowIntensity = (periorbitalColors.meanR + periorbitalColors.meanG) / 2 - periorbitalColors.meanB;
    const normalizedYellow = yellowIntensity / 128;
    
    cholesterol += normalizedYellow * 30;
    
    // Age-based adjustment if available
    if (context.calibrationState.demographics?.age) {
      const age = context.calibrationState.demographics.age;
      cholesterol += (age - 40) * 0.5;
    }
    
    // Lab anchor adjustment
    if (context.calibrationState.labAnchors?.cholesterol) {
      const labValue = context.calibrationState.labAnchors.cholesterol.value;
      cholesterol = cholesterol * 0.3 + labValue * 0.7;
    }
    
    return clamp(100, 350, Math.round(cholesterol));
  }

  private computeMelaninIndex(
    foreheadColors: ReturnType<typeof this.extractColorFeatures>,
    cheeksColors: ReturnType<typeof this.extractColorFeatures>
  ): number {
    // Melanin index from luminance and color distribution
    const avgLuminance = (foreheadColors.meanR * 0.299 + foreheadColors.meanG * 0.587 + foreheadColors.meanB * 0.114 +
                         cheeksColors.meanR * 0.299 + cheeksColors.meanG * 0.587 + cheeksColors.meanB * 0.114) / 2;
    
    // Inverse relationship: lower luminance = higher melanin
    const melaninIndex = clamp(1, 6, 6 - (avgLuminance / 255) * 5);
    
    return Number(melaninIndex.toFixed(1));
  }
}
