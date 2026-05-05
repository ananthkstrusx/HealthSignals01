/**
 * Temperature Node
 * Estimates core body temperature from facial thermal features
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult, 
  ROITimeSeries,
  clamp 
} from './NodeEngine';
import { 
  computeSignalConfidence 
} from './SignalConfidenceCalculator';
import { nodeConfidenceThresholds } from './nodeConfig';

export interface TemperatureInput {
  roiTimeSeries: ROITimeSeries;
  hr: number;
  hrv: { rmssd: number; lfHf: number };
  rr: number;
  perfusionIndex: number;
  sqiPerRoi: Record<string, number>;
  sqiGlobal: number;
  ambientTemperature?: number; // If available from device
}

export interface TemperatureOutput {
  coreTemperature: { value: number; confidence: number };
  skinTemperature: { value: number; confidence: number };
  thermalVariability: { value: number; confidence: number };
  feverRisk: 'low' | 'moderate' | 'elevated';
}

export class TemperatureNode implements ProcessingNode<TemperatureInput, TemperatureOutput> {
  name = 'TemperatureNode';
  version = '2.0.0';

  async process(input: TemperatureInput, context: NodeContext): Promise<NodeResult<TemperatureOutput>> {
    const startTime = performance.now();
    
    // Extract thermal features from R/B color ratio
    const thermalFeatures = this.extractThermalFeatures(input.roiTimeSeries);
    
    // Estimate skin temperature from facial color
    const skinTemp = this.estimateSkinTemperature(thermalFeatures, input.ambientTemperature);
    
    // Estimate core temperature from skin temp, HR, HRV, and RR
    const coreTemp = this.estimateCoreTemperature(
      skinTemp,
      input.hr,
      input.hrv,
      input.rr,
      input.perfusionIndex,
      context
    );
    
    // Compute thermal variability
    const thermalVariability = this.computeThermalVariability(input.roiTimeSeries);
    
    // Assess fever risk
    const feverRisk = this.assessFeverRisk(coreTemp, thermalVariability);
    
    // Compute signal-driven confidence
    const colorStability = thermalFeatures.stability;
    const perfusionQuality = clamp(0, 1, input.perfusionIndex);
    
    const confidence = computeSignalConfidence({
      sqiRppg: input.sqiGlobal,
      temporalStability: colorStability,
      physiologicConsistency: this.checkThermalConsistency(coreTemp, skinTemp, input.hr),
      crossRoiAgreement: this.computeRoiThermalAgreement(input.roiTimeSeries),
    }) * perfusionQuality;
    
    const processingTimeMs = performance.now() - startTime;
    
    return {
      data: {
        coreTemperature: { value: coreTemp, confidence: confidence * 0.85 },
        skinTemperature: { value: skinTemp, confidence: confidence * 0.9 },
        thermalVariability: { value: thermalVariability, confidence: confidence * 0.8 },
        feverRisk,
      },
      confidence,
      uncertainty: 1 - confidence,
      metadata: {
        processingTimeMs,
        signalQuality: input.sqiGlobal,
        suppressed: confidence < nodeConfidenceThresholds.temperature,
        suppressionReason: confidence < nodeConfidenceThresholds.temperature 
          ? 'Insufficient thermal signal quality' 
          : undefined,
      },
    };
  }

  getRequiredInputs(): string[] {
    return ['roiTimeSeries', 'hr', 'hrv', 'rr', 'perfusionIndex', 'sqiPerRoi', 'sqiGlobal'];
  }

  getConfidenceThreshold(): number {
    return nodeConfidenceThresholds.temperature;
  }

  private extractThermalFeatures(roiTimeSeries: ROITimeSeries): {
    foreheadRBRatio: number;
    cheeksRBRatio: number;
    stability: number;
  } {
    const foreheadRatios = this.computeRBRatios(roiTimeSeries.forehead);
    const cheeksRatios = this.computeRBRatios(roiTimeSeries.cheeks);
    
    // Stability is based on ratio consistency
    const foreheadStability = this.computeRatioStability(foreheadRatios);
    const cheeksStability = this.computeRatioStability(cheeksRatios);
    
    return {
      foreheadRBRatio: foreheadRatios.length > 0 
        ? foreheadRatios.reduce((a, b) => a + b, 0) / foreheadRatios.length 
        : 0, // NO static fallback - 0 = no data
      cheeksRBRatio: cheeksRatios.length > 0 
        ? cheeksRatios.reduce((a, b) => a + b, 0) / cheeksRatios.length 
        : 0, // NO static fallback
      stability: (foreheadStability + cheeksStability) / 2,
    };
  }

  private computeRBRatios(roiData: number[][]): number[] {
    return roiData
      .filter(frame => frame.length >= 3 && frame[2] > 10)
      .map(frame => frame[0] / Math.max(frame[2], 1));
  }

  private computeRatioStability(ratios: number[]): number {
    if (ratios.length < 2) return 0; // NO static fallback - 0 = no data
    
    const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    const variance = ratios.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / ratios.length;
    const cv = Math.sqrt(variance) / Math.max(mean, 0.001);
    
    // Lower CV = higher stability
    return clamp(0, 1, 1 - cv * 3);
  }

  private estimateSkinTemperature(
    thermalFeatures: ReturnType<typeof this.extractThermalFeatures>,
    ambientTemp?: number
  ): number {
    // Base skin temperature (normal facial skin ~33-34°C)
    let skinTemp = 33.5;
    
    // R/B ratio contribution (higher ratio suggests warmer)
    const avgRBRatio = (thermalFeatures.foreheadRBRatio + thermalFeatures.cheeksRBRatio) / 2;
    const rbEffect = (avgRBRatio - 1.0) * 2;
    skinTemp += rbEffect;
    
    // Forehead is typically more stable for temperature
    const foreheadWeight = 0.6;
    skinTemp = skinTemp * (1 - foreheadWeight) + 
               (33 + (thermalFeatures.foreheadRBRatio - 0.9) * 3) * foreheadWeight;
    
    // Adjust for ambient temperature if available
    if (ambientTemp !== undefined) {
      // Skin temp adapts somewhat to ambient
      const ambientEffect = (ambientTemp - 22) * 0.05;
      skinTemp += ambientEffect;
    }
    
    return clamp(30, 38, Number(skinTemp.toFixed(1)));
  }

  private estimateCoreTemperature(
    skinTemp: number,
    hr: number,
    hrv: { rmssd: number; lfHf: number },
    rr: number,
    perfusion: number,
    context: NodeContext
  ): number {
    // Core temp is typically 0.5-1°C higher than skin
    let coreTemp = skinTemp + 0.8;
    
    // HR contribution: fever typically elevates HR
    // ~10 bpm increase per 1°C
    const hrContribution = (hr - 70) / 10 * 0.1;
    coreTemp += hrContribution;
    
    // RR contribution: elevated RR can indicate fever
    const rrContribution = (rr - 15) / 5 * 0.15;
    coreTemp += rrContribution;
    
    // Low HRV can indicate immune activation
    const hrvContribution = (50 - Math.min(hrv.rmssd, 80)) / 50 * 0.2;
    coreTemp += hrvContribution;
    
    // High perfusion can indicate vasodilation from fever
    const perfusionContribution = (perfusion - 0.8) * 0.3;
    coreTemp += perfusionContribution;
    
    // Apply demographics if available (age affects baseline)
    if (context.calibrationState.demographics?.age) {
      const age = context.calibrationState.demographics.age;
      // Elderly tend to have slightly lower baseline
      if (age > 65) {
        coreTemp -= 0.2;
      }
    }
    
    return clamp(35, 42, Number(coreTemp.toFixed(1)));
  }

  private computeThermalVariability(roiTimeSeries: ROITimeSeries): number {
    // Thermal variability from R/B ratio changes
    const foreheadRatios = this.computeRBRatios(roiTimeSeries.forehead);
    const cheeksRatios = this.computeRBRatios(roiTimeSeries.cheeks);
    
    const foreheadVar = this.computeVariability(foreheadRatios);
    const cheeksVar = this.computeVariability(cheeksRatios);
    
    return (foreheadVar + cheeksVar) / 2;
  }

  private computeVariability(values: number[]): number {
    if (values.length < 2) return 0;
    
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  private assessFeverRisk(coreTemp: number, variability: number): 'low' | 'moderate' | 'elevated' {
    if (coreTemp >= 38.0) {
      return 'elevated';
    } else if (coreTemp >= 37.5 || (coreTemp >= 37.2 && variability > 0.1)) {
      return 'moderate';
    }
    return 'low';
  }

  private checkThermalConsistency(coreTemp: number, skinTemp: number, hr: number): number {
    // Core should be 0.5-1.5°C higher than skin
    const tempDiff = coreTemp - skinTemp;
    const tempConsistency = tempDiff >= 0.3 && tempDiff <= 2.0 ? 1 : 0.5;
    
    // Fever should correlate with elevated HR
    const feverHrConsistency = 
      (coreTemp > 37.5 && hr > 80) || (coreTemp <= 37.5 && hr <= 90) ? 1 : 0.7;
    
    return (tempConsistency + feverHrConsistency) / 2;
  }

  private computeRoiThermalAgreement(roiTimeSeries: ROITimeSeries): number {
    const foreheadRatios = this.computeRBRatios(roiTimeSeries.forehead);
    const cheeksRatios = this.computeRBRatios(roiTimeSeries.cheeks);
    
    if (foreheadRatios.length === 0 || cheeksRatios.length === 0) return 0.5;
    
    const foreheadMean = foreheadRatios.reduce((a, b) => a + b, 0) / foreheadRatios.length;
    const cheeksMean = cheeksRatios.reduce((a, b) => a + b, 0) / cheeksRatios.length;
    
    const diff = Math.abs(foreheadMean - cheeksMean);
    
    // Smaller difference = higher agreement
    return clamp(0, 1, 1 - diff * 2);
  }
}
