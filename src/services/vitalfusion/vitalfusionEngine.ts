/**
 * VitalFusion Engine - DEPRECATED STUB
 * 
 * This module is deprecated. Use AcuVital One rppgPipeline.ts for all scan processing.
 * 
 * @deprecated Use src/services/acuvital/rppgPipeline.ts
 */

export interface VitalFusionEngineConfig {
  userId?: string;
  mode?: string;
  [key: string]: any;
}

export interface VitalFusionEngineResult {
  success: boolean;
  vitals?: Record<string, number>;
  metabolic?: Record<string, number>;
}

export interface VitalFusionOutput {
  vitals?: any;
  metabolic?: any;
  electrolytes?: any;
  renal?: any;
  composite_scores?: any;
  cognitive?: any;
  timestamp?: string;
  biomarkers?: any;
  signalQuality?: any;
  compositeIndices?: any;
}

/**
 * @deprecated - Use executeAcuVitalPipeline from src/services/acuvital/rppgPipeline.ts
 */
export class VitalFusionEngine {
  constructor(_config?: VitalFusionEngineConfig | string) {
    console.warn('[DEPRECATED] VitalFusionEngine - use AcuVital pipeline');
  }

  async process(_signals: any): Promise<VitalFusionEngineResult> {
    console.warn('[DEPRECATED] VitalFusionEngine.process - use executeAcuVitalPipeline');
    return { success: false };
  }

  async processMultiModal(_videoElement: any, _progressCallback?: any, _config?: any): Promise<VitalFusionOutput> {
    console.warn('[DEPRECATED] VitalFusionEngine.processMultiModal - use AcuVital pipeline');
    return {};
  }

  reset(): void {}
}

export function createVitalFusionEngine(_config?: VitalFusionEngineConfig | string): VitalFusionEngine {
  return new VitalFusionEngine(_config);
}
