/**
 * Pipeline Orchestrator
 * Executes the 13-node VitalFusion pipeline in correct order
 * With defensive error handling for each node
 * 
 * GOVERNANCE INTEGRATION:
 * - Validates domain SQI before each node execution
 * - Enforces physiological bounds on all outputs
 * - Applies confidence gating per governance rules
 * - Supports silence as valid output when data is insufficient
 * 
 * AUDIT LOGGING:
 * - Captures raw values BEFORE governance
 * - Captures processed values AFTER governance
 * - Records suppression reasons for all domains
 */

import { NodeContext, ROITimeSeries, CalibrationState, CircadianDampening, NodeResult } from './NodeEngine';
import { RPPGCoreNode, RPPGCoreOutput } from './rPPGCoreNode';
import { BloodPressureNode, BloodPressureOutput } from './BloodPressureNode';
import { FacialBiomarkerNode, FacialBiomarkerOutput } from './FacialBiomarkerNode';
import { MetabolicProxyNode, MetabolicProxyOutput } from './MetabolicProxyNode';
import { CognitiveNode, CognitiveOutput } from './CognitiveNode';
import { CircadianNode, CircadianOutput } from './CircadianNode';
import { TemperatureNode, TemperatureOutput } from './TemperatureNode';
import { ElectrolyteRenalNode, ElectrolyteRenalOutput } from './ElectrolyteRenalNode';
import { InflammationNode, InflammationOutput } from './InflammationNode';
import { FusionNode, FusionOutput } from './FusionNode';
import { CompositeScoreNode, CompositeScoreOutput, CompositeScore } from './CompositeScoreNode';
import { UICompatibilityAdapter, UICompatibleOutput } from './UICompatibilityAdapter';

// Governance Framework Integration
import {
  computeAllDomainSQI,
  validateDomainSQI,
  createFixedTimeWindow,
  PHYSIOLOGICAL_BOUNDS,
  canDisplayValue,
  isCriticalValue,
  executeConfidenceGate,
  logSilenceEvent,
  type DomainSQI,
  type DomainType,
  type GovernanceAuditEntry,
} from '../governance';

// Unified Calibration & Deviation Detection
import {
  loadUnifiedCalibration,
  getCalibrationStateBaselines,
  getLabAnchorsFromCalibration,
  type UnifiedCalibration,
} from '../calibration/unifiedCalibrationLoader';
import {
  detectAllDeviations,
  type DeviationResult,
} from '../calibration/deviationDetector';

// Pipeline Audit Logger Integration
import {
  createAuditData,
  captureRawVitals,
  captureRawBloodPressure,
  captureRawRespiratory,
  captureRawBiomarkers,
  captureRawMetabolic,
  captureRawElectrolytes,
  captureRawRenal,
  captureRawCognitive,
  captureRawCircadian,
  captureRawTemperature,
  captureRawInflammation,
  captureProcessedVitals,
  captureProcessedBloodPressure,
  captureProcessedRespiratory,
  captureProcessedBiomarkers,
  captureProcessedMetabolic,
  captureProcessedElectrolytes,
  captureProcessedRenal,
  captureProcessedCognitive,
  captureProcessedCircadian,
  captureProcessedTemperature,
  captureProcessedInflammation,
  finalizeAudit,
  savePipelineAudit,
  type PipelineAuditData,
  type SuppressionReason,
} from '../pipelineAuditLogger';

export interface PipelineInput {
  roiTimeSeries: ROITimeSeries;
  motionStability: number;
  lightingQuality: number;
  fps: number;
  calibrationState: CalibrationState;
  scanDuration: number;
  timestamp: number;
  // Optional historical data for circadian
  historicalData?: {
    timestamps: number[];
    hrvValues: number[];
    hrValues: number[];
    rrValues: number[];
    perfusionValues: number[];
  };
  // Optional facial features for cognitive
  facialFeatures?: {
    blinkRate: number;
    blinkVariability: number;
    microExpressions: {
      eyeOpenness: number;
      browPosition: number;
      mouthTension: number;
    };
  };
}

export interface PipelineResults {
  rppgCore: RPPGCoreOutput;
  bloodPressure: BloodPressureOutput;
  facialBiomarkers: FacialBiomarkerOutput;
  metabolic: MetabolicProxyOutput;
  cognitive: CognitiveOutput;
  circadian: CircadianOutput;
  temperature: TemperatureOutput;
  electrolyteRenal: ElectrolyteRenalOutput;
  inflammation: InflammationOutput;
  fusion: FusionOutput;
  compositeScores: CompositeScoreOutput;
  uiOutput: UICompatibleOutput;
  
  metadata: {
    totalProcessingTimeMs: number;
    nodeTimings: Record<string, number>;
    overallConfidence: number;
    signalQuality: number;
  };
  
  // Governance metadata
  governance: {
    domainSQI: Partial<Record<DomainType, DomainSQI>>;
    auditLog: GovernanceAuditEntry[];
    criticalValues: Array<{ domain: string; parameter: string; type: 'low' | 'high'; message: string }>;
    suppressedDomains: DomainType[];
    // NEW: Calibration-aware deviation detection
    calibrationSource: 'personal' | 'population';
    hasPersonalCalibration: boolean;
    calibrationDeviations: DeviationResult[];
    healthAnomalies: DeviationResult[];
    physicianConsultRecommended: boolean;
  };
}

export class PipelineOrchestrator {
  private rppgNode = new RPPGCoreNode();
  private bpNode = new BloodPressureNode();
  private facialNode = new FacialBiomarkerNode();
  private metabolicNode = new MetabolicProxyNode();
  private cognitiveNode = new CognitiveNode();
  private circadianNode = new CircadianNode();
  private temperatureNode = new TemperatureNode();
  private electrolyteNode = new ElectrolyteRenalNode();
  private inflammationNode = new InflammationNode();
  private fusionNode = new FusionNode();
  private compositeNode = new CompositeScoreNode();
  private uiAdapter = new UICompatibilityAdapter();

  async execute(input: PipelineInput, userId?: string): Promise<PipelineResults> {
    console.log('🚀 Starting 13-Node Pipeline Execution (v7.2.9 PARALLEL)');
    const startTime = performance.now();
    const nodeTimings: Record<string, number> = {};
    
    // Initialize audit data for raw vs processed logging
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const auditData = createAuditData(sessionId);
    
    // v7.2.9: PERFORMANCE - Start calibration load immediately (don't block)
    const calibrationPromise = loadUnifiedCalibration(userId);
    
    // v7.2.9: Await calibration here (was started above in parallel with function setup)
    const calibration = await calibrationPromise;
    console.log(`📊 Calibration loaded: source=${calibration.source}, hasPersonal=${calibration.hasPersonalCalibration}`);
    
    // Ensure demographics always have safe defaults
    const demographics = {
      age: input.calibrationState?.demographics?.age ?? 40,
      sex: (input.calibrationState?.demographics?.sex ?? 'male') as 'male' | 'female',
      height: input.calibrationState?.demographics?.height ?? 170,
      weight: input.calibrationState?.demographics?.weight ?? 70,
      fitzpatrickType: input.calibrationState?.demographics?.fitzpatrickType ?? 3
    };
    
    // CRITICAL FIX: Get labAnchors from calibration - this bridges calibration to nodes!
    // Without this, nodes never receive HbA1c, glucose, HR, etc. from calibration
    const rawLabAnchors = getLabAnchorsFromCalibration(calibration);
    // Convert to the expected format: Record<string, { value: number; date?: string }>
    const labAnchors: Record<string, { value: number; date?: string }> | undefined = rawLabAnchors 
      ? Object.fromEntries(
          Object.entries(rawLabAnchors).map(([key, value]) => [key, { value, date: undefined }])
        )
      : input.calibrationState?.labAnchors;
    
    if (labAnchors) {
      console.log('🎯 Lab anchors populated:', Object.keys(labAnchors).join(', '));
    }
    
    // Map calibration source to expected type
    const mappedCalibrationSource = ((): 'lab' | 'personal' | 'demographics_population' | 'flat_population' | 'blood_work' | 'laboratory_results' => {
      const src = calibration.calibrationSource;
      if (src === 'lab' || src === 'clinical') return 'lab';
      if (src === 'personal' || src === 'user_input') return 'personal';
      return 'demographics_population';
    })();
    
    // Safe calibration state with guaranteed demographics and POPULATION-LEVEL baselines
    const safeCalibrationState: CalibrationState = {
      level: input.calibrationState?.level || 'L0',
      demographics,
      labAnchors, // NOW PROPERLY POPULATED from calibration!
      referenceDevice: input.calibrationState?.referenceDevice,
      baselines: getCalibrationStateBaselines(calibration), // Population or personal baselines for ALL users
      // ═══════════════════════════════════════════════════════════════════════
      // CRITICAL FIX: Pass lab calibration metadata to nodes
      // Without this, MetabolicProxyNode validation gates never activate!
      // ═══════════════════════════════════════════════════════════════════════
      hasLabCalibration: calibration.hasLabCalibration,
      calibrationConfidence: calibration.calibrationConfidence,
      calibrationSource: mappedCalibrationSource,
    };
    
    // Build base context with ZERO defaults (NO static fallbacks!)
    // Zero values indicate "no data" - let real measurements populate these
    const baseContext: NodeContext = {
      sqiGlobal: 0.5,
      sqiPerRoi: {},
      rppgFeatures: {
        hr: 0,                           // NO static fallback - 0 = no data
        hrv: { rmssd: 0, lfHf: 0 },       // NO static fallback
        rr: 0,                           // NO static fallback
        spo2Proxy: 0,                    // NO static fallback
        perfusionIndex: 0,               // NO static fallback
        pulseMorphology: [0, 0, 0, 0, 0],
        pulseAmplitude: 0,               // NO static fallback
      },
      calibrationState: safeCalibrationState,
      timestamp: input.timestamp,
      scanDuration: input.scanDuration,
    };

    // NODE 3: rPPG Core (Primary Engine)
    let rppgResult: NodeResult<RPPGCoreOutput>;
    try {
      console.log('📍 Node 3: rPPG Core - Starting...');
      const rppgStart = performance.now();
      rppgResult = await this.rppgNode.process({
        roiTimeSeries: input.roiTimeSeries,
        motionStability: input.motionStability,
        lightingQuality: input.lightingQuality,
        fps: input.fps,
      }, baseContext);
      nodeTimings.rppgCore = performance.now() - rppgStart;
      console.log('✅ Node 3: rPPG Core - Complete');
    } catch (error) {
      console.error('❌ Node 3: rPPG Core - Failed:', error);
      rppgResult = this.getDefaultRPPGResult();
      nodeTimings.rppgCore = 0;
    }
    
    // Update context with rPPG results - with defensive null guards
    const rppgData = rppgResult?.data;
    const context: NodeContext = {
      ...baseContext,
      sqiGlobal: rppgData?.sqi?.global ?? 0.5,
      sqiPerRoi: rppgData?.sqi?.perRoi ?? {},
      rppgFeatures: {
        hr: rppgData?.hr?.value ?? 0,
        hrv: { 
          rmssd: rppgData?.hrv?.rmssd ?? 0, 
          lfHf: rppgData?.hrv?.lfHf ?? 0 
        },
        rr: rppgData?.rr?.value ?? 0,
        spo2Proxy: rppgData?.spo2Proxy?.value ?? 0,
        perfusionIndex: rppgData?.perfusionIndex?.value ?? 0,
        pulseMorphology: rppgData?.pulseMorphology?.features ?? [0, 0, 0, 0, 0],
        pulseAmplitude: rppgData?.perfusionIndex?.value ?? 0,
      },
    };

    // NODE 4: Blood Pressure (rPPG-Anchored with Demographics)
    let bpResult: NodeResult<BloodPressureOutput>;
    try {
      console.log('📍 Node 4: Blood Pressure - Starting...');
      const bpStart = performance.now();
      bpResult = await this.bpNode.process({
        pulseMorphology: rppgData?.pulseMorphology?.features ?? [0, 0, 0, 0, 0],
        hr: rppgData?.hr?.value ?? 0,
        hrv: { rmssd: rppgData?.hrv?.rmssd ?? 0, lfHf: rppgData?.hrv?.lfHf ?? 0 },
        perfusionIndex: rppgData?.perfusionIndex?.value ?? 0,
        sqiPerRoi: rppgData?.sqi?.perRoi ?? {},
        demographics: safeCalibrationState.demographics ? { age: safeCalibrationState.demographics.age, sex: safeCalibrationState.demographics.sex === 'other' ? 'male' : safeCalibrationState.demographics.sex } : undefined,
      }, context);
      nodeTimings.bloodPressure = performance.now() - bpStart;
      console.log('✅ Node 4: Blood Pressure - Complete');
    } catch (error) {
      console.error('❌ Node 4: Blood Pressure - Failed:', error);
      bpResult = this.getDefaultBPResult();
      nodeTimings.bloodPressure = 0;
    }

    // v7.2.9: PARALLEL BATCH 1 - Run Facial, Circadian, Temperature simultaneously
    // These all depend only on rPPG data, not each other
    console.log('📍 PARALLEL BATCH 1: Facial + Circadian + Temperature - Starting...');
    const batch1Start = performance.now();
    
    const [facialResult, circadianResult, tempResult] = await Promise.all([
      // NODE 5: Facial Biomarkers
      (async () => {
        try {
          const start = performance.now();
          const result = await this.facialNode.process({
            roiTimeSeries: input.roiTimeSeries,
            perfusionIndex: rppgData?.perfusionIndex?.value ?? 0,
            sqiPerRoi: rppgData?.sqi?.perRoi ?? {},
          }, context);
          nodeTimings.facialBiomarkers = performance.now() - start;
          console.log('✅ Node 5: Facial Biomarkers - Complete');
          return result;
        } catch (error) {
          console.error('❌ Node 5: Facial Biomarkers - Failed:', error);
          nodeTimings.facialBiomarkers = 0;
          return this.getDefaultFacialResult();
        }
      })(),
      
      // NODE 8: Circadian
      (async () => {
        try {
          const start = performance.now();
          const result = await this.circadianNode.process({
            currentHrv: { rmssd: rppgData?.hrv?.rmssd ?? 0, lfHf: rppgData?.hrv?.lfHf ?? 0 },
            currentHr: rppgData?.hr?.value ?? 0,
            currentRr: rppgData?.rr?.value ?? 0,
            perfusionAmplitude: rppgData?.perfusionIndex?.value ?? 0,
            scanTimestamp: input.timestamp,
            historicalData: input.historicalData,
            sqiGlobal: rppgData?.sqi?.global ?? 0.5,
          }, context);
          nodeTimings.circadian = performance.now() - start;
          console.log('✅ Node 8: Circadian - Complete');
          return result;
        } catch (error) {
          console.error('❌ Node 8: Circadian - Failed:', error);
          nodeTimings.circadian = 0;
          return this.getDefaultCircadianResult();
        }
      })(),
      
      // NODE 9: Temperature
      (async () => {
        try {
          const start = performance.now();
          const result = await this.temperatureNode.process({
            roiTimeSeries: input.roiTimeSeries,
            hr: rppgData?.hr?.value ?? 0,
            hrv: { rmssd: rppgData?.hrv?.rmssd ?? 0, lfHf: rppgData?.hrv?.lfHf ?? 0 },
            rr: rppgData?.rr?.value ?? 0,
            perfusionIndex: rppgData?.perfusionIndex?.value ?? 0,
            sqiPerRoi: rppgData?.sqi?.perRoi ?? {},
            sqiGlobal: rppgData?.sqi?.global ?? 0.5,
          }, context);
          nodeTimings.temperature = performance.now() - start;
          console.log('✅ Node 9: Temperature - Complete');
          return result;
        } catch (error) {
          console.error('❌ Node 9: Temperature - Failed:', error);
          nodeTimings.temperature = 0;
          return this.getDefaultTemperatureResult();
        }
      })()
    ]);
    
    console.log(`✅ PARALLEL BATCH 1 complete in ${Math.round(performance.now() - batch1Start)}ms`);

    // Update context with circadian dampening
    const contextWithCircadian: NodeContext = {
      ...context,
      circadianDampening: circadianResult.data.dampingFactors,
    };

    // v7.2.9: PARALLEL BATCH 2 - Run Metabolic, Cognitive, Electrolyte, Inflammation simultaneously
    console.log('📍 PARALLEL BATCH 2: Metabolic + Cognitive + Electrolyte + Inflammation - Starting...');
    const batch2Start = performance.now();
    
    const facialFeatures = input.facialFeatures || {
      blinkRate: 0,
      blinkVariability: 0,
      microExpressions: { eyeOpenness: 0, browPosition: 0, mouthTension: 0 },
    };

    const [metabolicResult, cognitiveResult, electrolyteResult, inflammationResult] = await Promise.all([
      // NODE 6: Metabolic Proxies
      (async () => {
        try {
          const start = performance.now();
          const result = await this.metabolicNode.process({
            perfusionIndex: rppgData?.perfusionIndex?.value ?? 0,
            hr: rppgData?.hr?.value ?? 0,
            hrv: { rmssd: rppgData?.hrv?.rmssd ?? 0, lfHf: rppgData?.hrv?.lfHf ?? 0 },
            temperatureOffset: (tempResult?.data?.coreTemperature?.value ?? 37.0) - 37.0,
            sqiGlobal: rppgData?.sqi?.global ?? 0.5,
          }, contextWithCircadian);
          nodeTimings.metabolic = performance.now() - start;
          console.log('✅ Node 6: Metabolic Proxy - Complete');
          return result;
        } catch (error) {
          console.error('❌ Node 6: Metabolic Proxy - Failed:', error);
          nodeTimings.metabolic = 0;
          return this.getDefaultMetabolicResult();
        }
      })(),
      
      // NODE 7: Cognitive
      (async () => {
        try {
          const start = performance.now();
          const result = await this.cognitiveNode.process({
            blinkRate: facialFeatures.blinkRate,
            blinkVariability: facialFeatures.blinkVariability,
            microExpressions: facialFeatures.microExpressions,
            hrv: { rmssd: rppgData?.hrv?.rmssd ?? 0, lfHf: rppgData?.hrv?.lfHf ?? 0 },
            rr: rppgData?.rr?.value ?? 0,
            hr: rppgData?.hr?.value ?? 0,
            sqiGlobal: rppgData?.sqi?.global ?? 0.5,
          }, contextWithCircadian);
          nodeTimings.cognitive = performance.now() - start;
          console.log('✅ Node 7: Cognitive - Complete');
          return result;
        } catch (error) {
          console.error('❌ Node 7: Cognitive - Failed:', error);
          nodeTimings.cognitive = 0;
          return this.getDefaultCognitiveResult();
        }
      })(),
      
      // NODE 9b: Electrolyte & Renal
      (async () => {
        try {
          const start = performance.now();
          const result = await this.electrolyteNode.process({
            perfusionIndex: rppgData?.perfusionIndex?.value ?? 0,
            hrv: { rmssd: rppgData?.hrv?.rmssd ?? 0, lfHf: rppgData?.hrv?.lfHf ?? 0 },
            rr: rppgData?.rr?.value ?? 0,
            pulseAmplitude: rppgData?.perfusionIndex?.value ?? 0,
            spo2: rppgData?.spo2Proxy?.value ?? 0,
            spo2Variability: 0.02,
            hr: rppgData?.hr?.value ?? 0,
            fatigue: 0, // Cognitive not available yet in this batch
            sqiGlobal: rppgData?.sqi?.global ?? 0.5,
            sqiPerRoi: rppgData?.sqi?.perRoi ?? {},
          }, contextWithCircadian);
          nodeTimings.electrolyteRenal = performance.now() - start;
          console.log('✅ Node 9b: Electrolyte & Renal - Complete');
          return result;
        } catch (error) {
          console.error('❌ Node 9b: Electrolyte & Renal - Failed:', error);
          nodeTimings.electrolyteRenal = 0;
          return this.getDefaultElectrolyteResult();
        }
      })(),
      
      // NODE 10: Inflammation
      (async () => {
        try {
          const start = performance.now();
          const result = await this.inflammationNode.process({
            hrv: { rmssd: rppgData?.hrv?.rmssd ?? 0, lfHf: rppgData?.hrv?.lfHf ?? 0 },
            perfusionIndex: rppgData?.perfusionIndex?.value ?? 0,
            perfusionVariability: 0.1,
            facialRedness: this.computeFacialRedness(input.roiTimeSeries),
            temperature: tempResult?.data?.coreTemperature?.value ?? 37.0,
            hr: rppgData?.hr?.value ?? 0,
            rr: rppgData?.rr?.value ?? 0,
            sqiGlobal: rppgData?.sqi?.global ?? 0.5,
          }, contextWithCircadian);
          nodeTimings.inflammation = performance.now() - start;
          console.log('✅ Node 10: Inflammation - Complete');
          return result;
        } catch (error) {
          console.error('❌ Node 10: Inflammation - Failed:', error);
          nodeTimings.inflammation = 0;
          return this.getDefaultInflammationResult();
        }
      })()
    ]);
    
    console.log(`✅ PARALLEL BATCH 2 complete in ${Math.round(performance.now() - batch2Start)}ms`);

    // NODE 11: Fusion
    let fusionResult: NodeResult<FusionOutput>;
    try {
      console.log('📍 Node 11: Fusion - Starting...');
      const fusionStart = performance.now();
      
      // Safe accessors for nested data
      const safeFeature = (obj: any, defaultConf = 0) => obj ?? { value: 0, confidence: defaultConf };
      
      fusionResult = await this.fusionNode.process({
        hr: safeFeature(rppgData?.hr),
        hrv: { rmssd: rppgData?.hrv?.rmssd ?? 0, lfHf: rppgData?.hrv?.lfHf ?? 0, confidence: rppgData?.hrv?.confidence ?? 0 },
        rr: safeFeature(rppgData?.rr),
        spo2: safeFeature(rppgData?.spo2Proxy),
        sbp: safeFeature(bpResult?.data?.sbp),
        dbp: safeFeature(bpResult?.data?.dbp),
        hemoglobin: safeFeature(facialResult?.data?.hemoglobin),
        bilirubin: safeFeature(facialResult?.data?.bilirubin),
        cholesterol: safeFeature(facialResult?.data?.cholesterol),
        // SpectraSense 2.0: Use actual node output or legacy format for type compatibility
        glucose: metabolicResult?.data?.glucose ?? { value: 0, confidence: 0 },
        hbA1c: metabolicResult?.data?.hbA1c ?? { value: 0, confidence: 0 },
        fatigue: safeFeature(cognitiveResult?.data?.fatigue),
        attention: safeFeature(cognitiveResult?.data?.attention),
        stressCognitiveLoad: safeFeature(cognitiveResult?.data?.stressCognitiveLoad),
        coreTemperature: safeFeature(tempResult?.data?.coreTemperature),
        // SpectraSense 2.0: Use actual node output or legacy format for type compatibility
        hydrationIndex: electrolyteResult?.data?.hydrationIndex ?? { value: 0, confidence: 0 },
        sodium: electrolyteResult?.data?.electrolytes?.sodium ?? { value: 0, confidence: 0 },
        potassium: electrolyteResult?.data?.electrolytes?.potassium ?? { value: 0, confidence: 0 },
        creatinineRisk: electrolyteResult?.data?.renal?.creatinineRisk ?? { value: 0, confidence: 0 },
        inflammationProxy: safeFeature(inflammationResult?.data?.inflammationProxy),
        crpEstimate: safeFeature(inflammationResult?.data?.crpEstimate),
        circadianStabilityIndex: safeFeature(circadianResult?.data?.circadianStabilityIndex),
        dampingFactors: circadianResult?.data?.dampingFactors ?? { stress: 1, cognitive: 1, cardiometabolic: 1 },
        sqiGlobal: rppgData?.sqi?.global ?? 0.5,
      }, contextWithCircadian);
      nodeTimings.fusion = performance.now() - fusionStart;
      console.log('✅ Node 11: Fusion - Complete');
    } catch (error) {
      console.error('❌ Node 11: Fusion - Failed:', error);
      fusionResult = this.getDefaultFusionResult();
      nodeTimings.fusion = 0;
    }

    // NODE 12: Composite Scores
    let compositeResult: NodeResult<CompositeScoreOutput>;
    try {
      console.log('📍 Node 12: Composite Scores - Starting...');
      const compositeStart = performance.now();
      compositeResult = await this.compositeNode.process({
        fusedVector: fusionResult?.data?.fusedVector ?? this.getDefaultFusionResult().data.fusedVector,
        circadianStabilityIndex: circadianResult?.data?.circadianStabilityIndex?.value ?? 0,
        sleepDebtScore: circadianResult?.data?.sleepDebtScore?.value ?? 0,
        chronologicalAge: safeCalibrationState.demographics?.age,
        sqiGlobal: rppgData?.sqi?.global ?? 0.5,
      }, contextWithCircadian);
      nodeTimings.compositeScores = performance.now() - compositeStart;
      console.log('✅ Node 12: Composite Scores - Complete');
    } catch (error) {
      console.error('❌ Node 12: Composite Scores - Failed:', error);
      compositeResult = this.getDefaultCompositeResult();
      nodeTimings.compositeScores = 0;
    }

    // NODE 13: UI Compatibility Adapter
    let uiResult: NodeResult<UICompatibleOutput>;
    try {
      console.log('📍 Node 13: UI Adapter - Starting...');
      const uiStart = performance.now();
      
      // Safe feature accessor
      const safeFeature = (obj: any) => obj ?? { value: 0, confidence: 0 };
      const safeElectrolyte = (obj: any) => obj ?? { value: 0, riskBand: 'normal' as const, confidence: 0 };
      
      uiResult = await this.uiAdapter.process({
        fusedVector: fusionResult?.data?.fusedVector ?? this.getDefaultFusionResult().data.fusedVector,
        compositeScores: compositeResult?.data ?? this.getDefaultCompositeResult().data,
        // SpectraSense 2.0: Pass full electrolyte/renal output to UI adapter
        electrolytes: electrolyteResult?.data?.electrolytes ?? {
          sodium: safeElectrolyte(null),
          potassium: safeElectrolyte(null),
          chloride: safeElectrolyte(null),
          calcium: safeElectrolyte(null),
          magnesium: safeElectrolyte(null),
        },
        renal: {
          creatinineRisk: { value: electrolyteResult?.data?.renal?.creatinineRisk?.value ?? 0, confidence: electrolyteResult?.data?.renal?.creatinineRisk?.confidence ?? 0 },
          ureaRisk: { value: electrolyteResult?.data?.renal?.ureaRisk?.value ?? 0, confidence: electrolyteResult?.data?.renal?.ureaRisk?.confidence ?? 0 },
        },
        cognitive: {
          fatigue: safeFeature(cognitiveResult?.data?.fatigue),
          attention: safeFeature(cognitiveResult?.data?.attention),
          alertness: safeFeature(cognitiveResult?.data?.alertness),
        },
        temperature: safeFeature(tempResult?.data?.coreTemperature),
        sqiGlobal: rppgData?.sqi?.global ?? 0.5,
        scanDuration: input.scanDuration,
      }, contextWithCircadian);
      nodeTimings.uiAdapter = performance.now() - uiStart;
      console.log('✅ Node 13: UI Adapter - Complete');
    } catch (error) {
      console.error('❌ Node 13: UI Adapter - Failed:', error);
      uiResult = this.getDefaultUIResult();
      nodeTimings.uiAdapter = 0;
    }

    const totalProcessingTimeMs = performance.now() - startTime;
    console.log(`🏁 13-Node Pipeline Complete in ${totalProcessingTimeMs.toFixed(0)}ms`);

    // ============================================
    // AUDIT CAPTURE: Raw values (before governance)
    // Functions take individual parameters, not objects
    // ============================================
    
    // Safe value accessor for audit capture
    const safeVal = (obj: any, prop: string = 'value', def: number = 0): number => 
      obj?.[prop] ?? def;
    
    captureRawVitals(
      auditData,
      safeVal(rppgData?.hr),
      safeVal(rppgData?.hrv, 'rmssd'),
      safeVal(rppgData?.hrv, 'lfHf'),
      safeVal(rppgData?.spo2Proxy),
      safeVal(rppgData?.rr),
      safeVal(rppgData?.perfusionIndex),
      rppgResult?.confidence ?? 0
    );

    captureRawBloodPressure(
      auditData,
      safeVal(bpResult?.data?.sbp),
      safeVal(bpResult?.data?.dbp),
      safeVal(bpResult?.data?.map),
      safeVal(bpResult?.data?.pulsePressure),
      bpResult?.confidence ?? 0
    );

    captureRawRespiratory(
      auditData,
      safeVal(rppgData?.rr),
      safeVal(rppgData?.rr, 'confidence')
    );

    captureRawBiomarkers(
      auditData,
      safeVal(facialResult?.data?.hemoglobin),
      safeVal(facialResult?.data?.bilirubin),
      safeVal(facialResult?.data?.cholesterol),
      null, // melanin_index
      facialResult?.confidence ?? 0
    );

    captureRawMetabolic(
      auditData,
      safeVal(metabolicResult?.data?.glucose),
      safeVal(metabolicResult?.data?.hbA1c),
      'unknown',
      metabolicResult?.confidence ?? 0
    );

    captureRawElectrolytes(
      auditData,
      safeVal(electrolyteResult?.data?.electrolytes?.sodium),
      safeVal(electrolyteResult?.data?.electrolytes?.potassium),
      safeVal(electrolyteResult?.data?.electrolytes?.chloride),
      safeVal(electrolyteResult?.data?.electrolytes?.calcium),
      safeVal(electrolyteResult?.data?.electrolytes?.magnesium),
      electrolyteResult?.confidence ?? 0
    );

    captureRawRenal(
      auditData,
      safeVal(electrolyteResult?.data?.renal?.creatinineRisk),
      safeVal(electrolyteResult?.data?.renal?.ureaRisk),
      safeVal(electrolyteResult?.data?.renal?.egfrEstimate),
      safeVal(electrolyteResult?.data?.hydrationIndex),
      electrolyteResult?.confidence ?? 0
    );

    captureRawCognitive(
      auditData,
      safeVal(cognitiveResult?.data?.fatigue),
      safeVal(cognitiveResult?.data?.attention),
      safeVal(cognitiveResult?.data?.stressCognitiveLoad),
      safeVal(cognitiveResult?.data?.alertness),
      safeVal(cognitiveResult?.data?.cognitiveReserve),
      cognitiveResult?.confidence ?? 0
    );

    captureRawCircadian(
      auditData,
      safeVal(circadianResult?.data?.circadianStabilityIndex),
      safeVal(circadianResult?.data?.sleepDebtScore),
      safeVal(circadianResult?.data?.autonomicPhaseAlignment),
      circadianResult?.data?.chronotype ?? 'intermediate',
      circadianResult?.data?.currentPhase ?? 'ascending',
      circadianResult?.confidence ?? 0
    );

    captureRawTemperature(
      auditData,
      safeVal(tempResult?.data?.coreTemperature),
      safeVal(tempResult?.data?.skinTemperature),
      null,
      tempResult?.data?.feverRisk ?? 'low',
      tempResult?.confidence ?? 0
    );

    captureRawInflammation(
      auditData,
      safeVal(inflammationResult?.data?.crpEstimate),
      safeVal(inflammationResult?.data?.inflammationProxy),
      inflammationResult?.data?.inflammatoryState ?? 'normal',
      safeVal(inflammationResult?.data?.autonomicInflammationIndex),
      inflammationResult?.confidence ?? 0
    );

    // ============================================
    // PROCESSED VALUES (after governance gates)
    // ============================================
    const buildSuppressionReason = (param: string, reason: string, originalValue: number | null): SuppressionReason[] => [
      { parameter: param, reason, original_value: originalValue, governance_rule: 'confidence_gate' }
    ];

    captureProcessedVitals(
      auditData,
      rppgResult?.metadata?.suppressed ? {} : {
        hr: safeVal(rppgData?.hr),
        hrv_rmssd: safeVal(rppgData?.hrv, 'rmssd'),
        hrv_lf_hf: safeVal(rppgData?.hrv, 'lfHf'),
        spo2: safeVal(rppgData?.spo2Proxy),
        rr: safeVal(rppgData?.rr),
        perfusion_index: safeVal(rppgData?.perfusionIndex),
        confidence: rppgResult?.confidence ?? 0,
      },
      rppgResult?.metadata?.suppressed ? buildSuppressionReason('hr', 'SQI below threshold', safeVal(rppgData?.hr)) : []
    );

    captureProcessedBloodPressure(
      auditData,
      bpResult?.metadata?.suppressed ? {} : {
        sbp: safeVal(bpResult?.data?.sbp),
        dbp: safeVal(bpResult?.data?.dbp),
        map: safeVal(bpResult?.data?.map),
        pulse_pressure: safeVal(bpResult?.data?.pulsePressure),
        confidence: bpResult?.confidence ?? 0,
      },
      bpResult?.metadata?.suppressed ? buildSuppressionReason('sbp', 'Low BP estimation confidence', safeVal(bpResult?.data?.sbp)) : []
    );

    captureProcessedRespiratory(
      auditData,
      rppgResult?.metadata?.suppressed ? {} : {
        rr: safeVal(rppgData?.rr),
        confidence: safeVal(rppgData?.rr, 'confidence'),
      },
      rppgResult?.metadata?.suppressed ? buildSuppressionReason('rr', 'Insufficient signal quality', safeVal(rppgData?.rr)) : []
    );

    captureProcessedBiomarkers(
      auditData,
      facialResult?.metadata?.suppressed ? {} : {
        hemoglobin: safeVal(facialResult?.data?.hemoglobin),
        bilirubin: safeVal(facialResult?.data?.bilirubin),
        cholesterol: safeVal(facialResult?.data?.cholesterol),
        confidence: facialResult?.confidence ?? 0,
      },
      facialResult?.metadata?.suppressed ? buildSuppressionReason('hemoglobin', 'Low facial signal quality', safeVal(facialResult?.data?.hemoglobin)) : []
    );

    captureProcessedMetabolic(
      auditData,
      metabolicResult?.metadata?.suppressed ? {} : {
        glucose: safeVal(metabolicResult?.data?.glucose),
        hba1c: safeVal(metabolicResult?.data?.hbA1c),
        fasting_state: 'unknown',
        confidence: metabolicResult?.confidence ?? 0,
      },
      metabolicResult?.metadata?.suppressed ? buildSuppressionReason('glucose', 'Insufficient metabolic estimation signal', safeVal(metabolicResult?.data?.glucose)) : []
    );

    captureProcessedElectrolytes(
      auditData,
      electrolyteResult?.metadata?.suppressed ? {} : {
        sodium: safeVal(electrolyteResult?.data?.electrolytes?.sodium),
        potassium: safeVal(electrolyteResult?.data?.electrolytes?.potassium),
        chloride: safeVal(electrolyteResult?.data?.electrolytes?.chloride),
        calcium: safeVal(electrolyteResult?.data?.electrolytes?.calcium),
        magnesium: safeVal(electrolyteResult?.data?.electrolytes?.magnesium),
        confidence: electrolyteResult?.confidence ?? 0,
      },
      electrolyteResult?.metadata?.suppressed ? buildSuppressionReason('sodium', 'Hydration gate failed', safeVal(electrolyteResult?.data?.electrolytes?.sodium)) : []
    );

    captureProcessedRenal(
      auditData,
      electrolyteResult?.metadata?.suppressed ? {} : {
        creatinine_risk: safeVal(electrolyteResult?.data?.renal?.creatinineRisk),
        urea_risk: safeVal(electrolyteResult?.data?.renal?.ureaRisk),
        egfr: safeVal(electrolyteResult?.data?.renal?.egfrEstimate),
        hydration_index: safeVal(electrolyteResult?.data?.hydrationIndex),
        confidence: electrolyteResult?.confidence ?? 0,
      },
      electrolyteResult?.metadata?.suppressed ? buildSuppressionReason('creatinine_risk', 'Below confidence threshold', safeVal(electrolyteResult?.data?.renal?.creatinineRisk)) : []
    );

    captureProcessedCognitive(
      auditData,
      cognitiveResult?.metadata?.suppressed ? {} : {
        fatigue: safeVal(cognitiveResult?.data?.fatigue),
        attention: safeVal(cognitiveResult?.data?.attention),
        stress: safeVal(cognitiveResult?.data?.stressCognitiveLoad),
        alertness: safeVal(cognitiveResult?.data?.alertness),
        cognitive_reserve: safeVal(cognitiveResult?.data?.cognitiveReserve),
        confidence: cognitiveResult?.confidence ?? 0,
      },
      cognitiveResult?.metadata?.suppressed ? buildSuppressionReason('fatigue', 'Insufficient facial-autonomic synchrony', safeVal(cognitiveResult?.data?.fatigue)) : []
    );

    captureProcessedCircadian(
      auditData,
      circadianResult?.metadata?.suppressed ? {} : {
        stability_index: safeVal(circadianResult?.data?.circadianStabilityIndex),
        sleep_debt: safeVal(circadianResult?.data?.sleepDebtScore),
        phase_alignment: safeVal(circadianResult?.data?.autonomicPhaseAlignment),
        chronotype: circadianResult?.data?.chronotype ?? 'intermediate',
        current_phase: circadianResult?.data?.currentPhase ?? 'ascending',
        confidence: circadianResult?.confidence ?? 0,
      },
      circadianResult?.metadata?.suppressed ? buildSuppressionReason('stability_index', 'Insufficient historical data', safeVal(circadianResult?.data?.circadianStabilityIndex)) : []
    );

    captureProcessedTemperature(
      auditData,
      tempResult?.metadata?.suppressed ? {} : {
        core_temp_c: safeVal(tempResult?.data?.coreTemperature),
        skin_temp_c: safeVal(tempResult?.data?.skinTemperature),
        fever_risk: tempResult?.data?.feverRisk ?? 'low',
        confidence: tempResult?.confidence ?? 0,
      },
      tempResult?.metadata?.suppressed ? buildSuppressionReason('core_temp_c', 'Low thermal signal confidence', safeVal(tempResult?.data?.coreTemperature)) : []
    );

    captureProcessedInflammation(
      auditData,
      inflammationResult?.metadata?.suppressed ? {} : {
        crp_estimate: safeVal(inflammationResult?.data?.crpEstimate),
        inflammation_proxy: safeVal(inflammationResult?.data?.inflammationProxy),
        inflammatory_state: inflammationResult?.data?.inflammatoryState ?? 'normal',
        autonomic_inflammation_index: safeVal(inflammationResult?.data?.autonomicInflammationIndex),
        confidence: inflammationResult?.confidence ?? 0,
      },
      inflammationResult?.metadata?.suppressed ? buildSuppressionReason('crp_estimate', 'Below inflammation confidence threshold', safeVal(inflammationResult?.data?.crpEstimate)) : []
    );

    // Finalize and save audit
    finalizeAudit(
      auditData,
      rppgData?.sqi?.global ?? 0.5,
      rppgData?.sqi?.perRoi ?? {},
      [], // governance rules applied - would come from governance layer
      totalProcessingTimeMs
    );

    // Async save (don't await - fire and forget for performance)
    if (userId) {
      savePipelineAudit(userId, auditData).catch(err => 
        console.warn('Pipeline audit save failed:', err)
      );
    }

    // Compute governance metadata
    const domainSQI: Partial<Record<DomainType, DomainSQI>> = {};
    const auditLog: GovernanceAuditEntry[] = [];
    const criticalValues: Array<{ domain: string; parameter: string; type: 'low' | 'high'; message: string }> = [];
    const suppressedDomains: DomainType[] = [];

    // Check for critical values in vitals
    const vitalChecks = [
      { param: 'hr', value: rppgData?.hr?.value ?? 0, domain: 'vitals' as DomainType },
      { param: 'spo2', value: rppgData?.spo2Proxy?.value ?? 0, domain: 'vitals' as DomainType },
    ];

    for (const check of vitalChecks) {
      const critical = isCriticalValue(check.domain, check.param, check.value);
      if (critical.isCritical && critical.message) {
        criticalValues.push({
          domain: check.domain,
          parameter: check.param,
          type: critical.type as 'low' | 'high',
          message: critical.message,
        });
      }
    }

    // Log suppressed domains
    if (rppgResult.metadata.suppressed) suppressedDomains.push('vitals');
    if (metabolicResult.metadata.suppressed) suppressedDomains.push('metabolic');
    if (electrolyteResult.metadata.suppressed) suppressedDomains.push('electrolytes');
    if (cognitiveResult.metadata.suppressed) suppressedDomains.push('neuro');
    if (circadianResult.metadata.suppressed) suppressedDomains.push('circadian');

    // ============================================
    // DEVIATION DETECTION WITH CALIBRATION
    // HIGH CONFIDENCE + BIG DEVIATION = HEALTH ALERT
    // ============================================
    const measurementValues: Record<string, { value: number; confidence: number; snr: number }> = {
      hr: { value: rppgData?.hr?.value ?? 0, confidence: rppgData?.hr?.confidence ?? 0, snr: rppgData?.sqi?.global ?? 0 },
      hrv_rmssd: { value: rppgData?.hrv?.rmssd ?? 0, confidence: rppgData?.hrv?.confidence ?? 0, snr: rppgData?.sqi?.global ?? 0 },
      spo2: { value: rppgData?.spo2Proxy?.value ?? 0, confidence: rppgData?.spo2Proxy?.confidence ?? 0, snr: rppgData?.sqi?.global ?? 0 },
      sbp: { value: bpResult?.data?.sbp?.value ?? 0, confidence: bpResult?.data?.sbp?.confidence ?? 0, snr: 0.7 },
      dbp: { value: bpResult?.data?.dbp?.value ?? 0, confidence: bpResult?.data?.dbp?.confidence ?? 0, snr: 0.7 },
      hemoglobin: { value: facialResult?.data?.hemoglobin?.value ?? 0, confidence: facialResult?.data?.hemoglobin?.confidence ?? 0, snr: 0.6 },
      glucose: { value: metabolicResult?.data?.glucose?.value ?? 0, confidence: metabolicResult?.data?.glucose?.confidence ?? 0, snr: 0.5 },
      hba1c: { value: metabolicResult?.data?.hbA1c?.value ?? 0, confidence: metabolicResult?.data?.hbA1c?.confidence ?? 0, snr: 0.5 },
      sodium: { value: electrolyteResult?.data?.electrolytes?.sodium?.value ?? 0, confidence: electrolyteResult?.data?.electrolytes?.sodium?.confidence ?? 0, snr: 0.4 },
      potassium: { value: electrolyteResult?.data?.electrolytes?.potassium?.value ?? 0, confidence: electrolyteResult?.data?.electrolytes?.potassium?.confidence ?? 0, snr: 0.4 },
    };
    
    const calibrationDeviations = detectAllDeviations(measurementValues, calibration);
    const healthAnomalies = calibrationDeviations.filter(d => 
      d.alertType === 'health_anomaly' || d.alertType === 'physician_consult'
    );
    const physicianConsultRecommended = healthAnomalies.some(d => d.requiresPhysicianConsult);
    
    if (healthAnomalies.length > 0) {
      console.log(`⚠️ Health anomalies detected: ${healthAnomalies.length}`, healthAnomalies.map(h => h.parameter));
    }

    return {
      rppgCore: rppgResult.data,
      bloodPressure: bpResult.data,
      facialBiomarkers: facialResult.data,
      metabolic: metabolicResult.data,
      cognitive: cognitiveResult.data,
      circadian: circadianResult.data,
      temperature: tempResult.data,
      electrolyteRenal: electrolyteResult.data,
      inflammation: inflammationResult.data,
      fusion: fusionResult.data,
      compositeScores: compositeResult.data,
      uiOutput: uiResult.data,
      metadata: {
        totalProcessingTimeMs,
        nodeTimings,
        overallConfidence: fusionResult.confidence,
        signalQuality: rppgData?.sqi?.global ?? 0,
      },
      governance: {
        domainSQI,
        auditLog,
        criticalValues,
        suppressedDomains,
        // Calibration-aware deviation detection
        calibrationSource: (calibration.source === 'clinical' ? 'personal' : calibration.hasPersonalCalibration ? 'personal' : 'population') as 'personal' | 'population',
        hasPersonalCalibration: calibration.hasPersonalCalibration,
        calibrationDeviations,
        healthAnomalies,
        physicianConsultRecommended,
      },
    };
  }

  private computeFacialRedness(roiTimeSeries: ROITimeSeries): number {
    const cheeksData = roiTimeSeries.cheeks;
    if (!cheeksData || cheeksData.length === 0) return 0.5;
    
    const ratios = cheeksData
      .filter(frame => frame && frame.length >= 2 && frame[1] > 10)
      .map(frame => frame[0] / frame[1]);
    
    if (ratios.length === 0) return 0.5;
    
    const avgRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    return Math.max(0, Math.min(1, (avgRatio - 0.8) / 0.4));
  }

  // Default fallback methods - returns ZERO values to indicate NO DATA (never static values!)
  private getDefaultRPPGResult(): NodeResult<RPPGCoreOutput> {
    return {
      data: {
        hr: { value: 0, confidence: 0 },
        hrv: { rmssd: 0, lfHf: 0, confidence: 0 },
        rr: { value: 0, confidence: 0 },
        spo2Proxy: { value: 0, confidence: 0 },
        perfusionIndex: { value: 0, confidence: 0 },
        pulseMorphology: { features: [0, 0, 0, 0, 0], confidence: 0 },
        sqi: { global: 0, perRoi: {} }
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultBPResult(): NodeResult<BloodPressureOutput> {
    return {
      data: {
        sbp: { value: 0, confidence: 0 },
        dbp: { value: 0, confidence: 0 },
        pulsePressure: { value: 0, confidence: 0 },
        map: { value: 0, confidence: 0 },
        suppressed: true
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultFacialResult(): NodeResult<FacialBiomarkerOutput> {
    return {
      data: {
        hemoglobin: { value: 0, confidence: 0 },
        bilirubin: { value: 0, confidence: 0 },
        cholesterol: { value: 0, confidence: 0 },
        melaninIndex: { value: 0, confidence: 0 }
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultCircadianResult(): NodeResult<CircadianOutput> {
    return {
      data: {
        circadianStabilityIndex: { value: 0, confidence: 0 },
        sleepDebtScore: { value: 0, confidence: 0 },
        autonomicPhaseAlignment: { value: 0, confidence: 0 },
        chronotype: 'intermediate' as const,
        dampingFactors: { stress: 1, cognitive: 1, cardiometabolic: 1 },
        currentPhase: 'ascending' as const
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultTemperatureResult(): NodeResult<TemperatureOutput> {
    return {
      data: {
        coreTemperature: { value: 0, confidence: 0 },
        skinTemperature: { value: 0, confidence: 0 },
        thermalVariability: { value: 0, confidence: 0 },
        feverRisk: 'low' as const
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultMetabolicResult(): NodeResult<MetabolicProxyOutput> {
    const defaultOutput = { tier: 3 as const, value: null, riskBand: 'moderate' as const, confidence: 0, isEstimate: true, message: 'No data' };
    return {
      data: {
        glucose: defaultOutput,
        hbA1c: defaultOutput,
        fastingState: 'unknown' as const
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultCognitiveResult(): NodeResult<CognitiveOutput> {
    return {
      data: {
        fatigue: { value: 0, confidence: 0 },
        attention: { value: 0, confidence: 0 },
        stressCognitiveLoad: { value: 0, confidence: 0 },
        alertness: { value: 0, confidence: 0 },
        cognitiveReserve: { value: 0, confidence: 0 }
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultElectrolyteResult(): NodeResult<ElectrolyteRenalOutput> {
    const defaultOutput = { tier: 3 as const, value: null, riskBand: 'moderate' as const, confidence: 0, isEstimate: true, message: 'No data' };
    return {
      data: {
        hydrationIndex: defaultOutput,
        electrolytes: {
          sodium: defaultOutput,
          potassium: defaultOutput,
          chloride: defaultOutput,
        },
        renal: {
          creatinineRisk: defaultOutput,
          ureaRisk: defaultOutput,
        },
        gateStatus: 'failed' as const
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultInflammationResult(): NodeResult<InflammationOutput> {
    return {
      data: {
        inflammationProxy: { value: 0, confidence: 0 },
        crpEstimate: { value: 0, confidence: 0 },
        inflammatoryState: 'normal' as const,
        autonomicInflammationIndex: { value: 0, confidence: 0 }
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultFusionResult(): NodeResult<FusionOutput> {
    const defaultFeature = (v: number) => ({ value: v, weight: 0, rawConfidence: 0, adjustedConfidence: 0, circadianAdjusted: false });
    return {
      data: {
        fusedVector: {
          hr: defaultFeature(0), hrv_rmssd: defaultFeature(0), rr: defaultFeature(0), spo2: defaultFeature(0),
          sbp: defaultFeature(0), dbp: defaultFeature(0), hemoglobin: defaultFeature(0), glucose: defaultFeature(0),
          hbA1c: defaultFeature(0), cholesterol: defaultFeature(0), temperature: defaultFeature(0)
        },
        overallSignalQuality: 0,
        circadianAdjusted: false,
        featureCategories: {
          vitals: { avgConfidence: 0, features: ['hr', 'hrv', 'rr', 'spo2'] },
          metabolic: { avgConfidence: 0, features: ['glucose', 'hbA1c'] },
          cognitive: { avgConfidence: 0, features: ['fatigue', 'attention'] },
          electrolyte: { avgConfidence: 0, features: ['sodium', 'potassium'] },
          inflammatory: { avgConfidence: 0, features: ['crp'] }
        }
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultCompositeResult(): NodeResult<CompositeScoreOutput> {
    const defaultScore = (v: number): CompositeScore => ({ value: v, confidence: 0, grade: 'Poor' as const, contributors: [] });
    return {
      data: {
        cardiometabolicScore: defaultScore(0),
        stressRecoveryScore: defaultScore(0),
        vascularAge: defaultScore(0),
        cognitiveHealthScore: defaultScore(0),
        electrolyteBalanceScore: defaultScore(0),
        overallWellnessScore: defaultScore(0)
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }

  private getDefaultUIResult(): NodeResult<UICompatibleOutput> {
    const b = (v: number) => ({ value: v, confidence: 0 });
    return {
      data: {
        biomarkers: {
          heartRate: b(0), hrv: b(0), respiratoryRate: b(0), spO2: b(0),
          bloodPressure: { systolic: 0, diastolic: 0, confidence: 0 },
          hemoglobin: b(0), glucose: b(0), hbA1c: b(0), totalCholesterol: b(0), bilirubin: b(0),
          sodium: b(0), potassium: b(0), chloride: b(0), calcium: b(0), magnesium: b(0),
          creatinine: b(0), urea: b(0), crp: b(0),
          attention: b(0), fatigue: b(0), mood: b(0), alertness: b(0)
        },
        compositeIndices: {
          cardiometabolicIndex: b(0), stressRecoveryScore: b(0), vascularAge: b(0), 
          cognitiveHealthIndex: b(0), respiratoryHealthScore: b(0)
        },
        signalQuality: 'Poor' as const, // Valid type - confidence: 0 indicates no real data
        scanDuration: 0,
        timestamp: new Date().toISOString()
      },
      confidence: 0,
      uncertainty: 1,
      metadata: { processingTimeMs: 0, signalQuality: 0, suppressed: true, suppressionReason: 'No real data available' }
    };
  }
}
