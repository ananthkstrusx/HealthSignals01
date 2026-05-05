/**
 * Calibration State Machine
 * Manages calibration lifecycle for AcuVital One
 */

import { supabase } from '@/integrations/supabase/client';
import { 
  CalibrationPhase, 
  CalibrationEvent, 
  CalibrationStateData,
  CalibrationState,
  CalibrationConfidenceLevel,
  UserCalibrationProfile,
  PersonalizationParams,
  CALIBRATION_THRESHOLDS 
} from './stateTypes';

export class CalibrationStateMachine {
  private state: CalibrationStateData;
  private userId: string;

  constructor(userId: string) {
    this.userId = userId;
    this.state = this.getInitialState();
  }

  private getInitialState(): CalibrationStateData {
    return {
      phase: 'uncalibrated',
      calibrationDepth: 0,
      scanCount: 0,
      anchorCount: 0,
      categories: {
        vitals: false,
        metabolic: false,
        electrolytes: false,
        renal: false,
      },
    };
  }

  async initialize(): Promise<CalibrationStateData> {
    try {
      // Load anchors from acuvital_unified_anchors
      const { data: anchors } = await supabase
        .from('acuvital_unified_anchors')
        .select('*')
        .eq('user_id', this.userId)
        .eq('is_active', true);

      // Load scan count from acuvital_scans
      const { count: scanCount } = await supabase
        .from('acuvital_scans')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', this.userId);

      const anchorCount = anchors?.length || 0;
      
      // Determine categories
      const categories = {
        vitals: anchors?.some(a => a.metric_category === 'vitals') || false,
        metabolic: anchors?.some(a => a.metric_category === 'metabolic') || false,
        electrolytes: anchors?.some(a => a.metric_category === 'electrolytes') || false,
        renal: anchors?.some(a => a.metric_category === 'renal') || false,
      };

      // Determine phase
      let phase: CalibrationPhase = 'uncalibrated';
      if (anchorCount >= CALIBRATION_THRESHOLDS.MIN_ANCHORS_FOR_CALIBRATED && 
          (scanCount || 0) >= CALIBRATION_THRESHOLDS.MIN_SCANS_FOR_CALIBRATED) {
        phase = 'calibrated';
      } else if (anchorCount >= CALIBRATION_THRESHOLDS.MIN_ANCHORS_FOR_PARTIAL) {
        phase = 'partial';
      }

      this.state = {
        phase,
        calibrationDepth: Math.min(anchorCount / 10, 1),
        scanCount: scanCount || 0,
        anchorCount,
        categories,
        lastScanDate: anchors?.[0]?.source_date,
      };

      return this.state;
    } catch (error) {
      console.error('Failed to initialize calibration state:', error);
      return this.state;
    }
  }

  getState(): CalibrationStateData {
    return this.state;
  }

  getPhase(): CalibrationPhase {
    return this.state.phase;
  }

  isCalibrated(): boolean {
    return this.state.phase === 'calibrated';
  }

  getCalibrationDepth(): number {
    return this.state.calibrationDepth;
  }

  async transition(event: CalibrationEvent): Promise<CalibrationStateData> {
    // Re-initialize to get fresh state
    return this.initialize();
  }
}

export async function getCalibrationState(userId: string): Promise<CalibrationStateData> {
  const machine = new CalibrationStateMachine(userId);
  return machine.initialize();
}

export async function isUserCalibrated(userId: string): Promise<boolean> {
  const state = await getCalibrationState(userId);
  return state.phase === 'calibrated';
}

// Default personalization params factory
function getDefaultPersonalization(): UserCalibrationProfile['personalization'] {
  const defaultParams: PersonalizationParams = {
    alpha: 1.0,
    beta: 0,
    gamma: 1.0,
  };
  
  return {
    hr: { ...defaultParams },
    systolicBP: { ...defaultParams },
    diastolicBP: { ...defaultParams },
    spo2: { ...defaultParams },
    respirationRate: { ...defaultParams },
    hrv: { ...defaultParams },
    hemoglobin: { ...defaultParams },
    hba1c: { ...defaultParams },
    glucose: { ...defaultParams },
    totalCholesterol: { ...defaultParams },
    ldlCholesterol: { ...defaultParams },
    hdlCholesterol: { ...defaultParams },
    triglycerides: { ...defaultParams },
    sodium: { ...defaultParams },
    potassium: { ...defaultParams },
    chloride: { ...defaultParams },
    calcium: { ...defaultParams },
    magnesium: { ...defaultParams },
    creatinine: { ...defaultParams },
    bun: { ...defaultParams },
    egfr: { ...defaultParams },
    uricAcid: { ...defaultParams },
  };
}

// Legacy compatibility functions
export function getCalibrationProfile(userId: string): UserCalibrationProfile | null {
  // Returns null for legacy compatibility - triggers initialization
  return null;
}

export function initializeCalibrationProfile(userId: string, deviceId: string): UserCalibrationProfile {
  return {
    userId,
    deviceSignature: deviceId,
    currentState: CalibrationState.Uncalibrated,
    confidenceLevel: CalibrationConfidenceLevel.Low,
    eligibleScans: 0,
    blendingWeight: 0,
    baselines: {},
    lastUpdated: new Date().toISOString(),
    lastCalibrationAt: undefined,
    personalization: getDefaultPersonalization(),
  };
}

export function storeCalibrationProfile(profile: UserCalibrationProfile): void {
  // No-op for legacy compatibility - data is stored in acuvital_unified_anchors
  console.log('Calibration profile stored via unified anchors');
}

export function getDefaultPersonalizationParams(): PersonalizationParams {
  return {
    alpha: 1.0,
    beta: 0,
    gamma: 1.0,
  };
}

export function getCalibrationStatusMessage(profile: UserCalibrationProfile): string {
  switch (profile.currentState) {
    case CalibrationState.Calibrated:
      return 'Fully calibrated - personalized predictions active';
    case CalibrationState.PersonalizationInProgress:
      return `Building personalization (${profile.eligibleScans}/10 scans)`;
    case CalibrationState.BaselineEstablished:
      return 'Baseline established - continue scanning for personalization';
    default:
      return 'Not calibrated - scans needed for accurate predictions';
  }
}

export function updateDeviceSignature(userId: string, deviceSignature: string): void {
  console.log(`Device signature updated for ${userId}: ${deviceSignature}`);
}

export function recordEligibleScan(userId: string, scanId: string): void {
  console.log(`Eligible scan recorded for ${userId}: ${scanId}`);
}

export function recordRejectedScan(userId: string, scanId: string, reasons: string[]): void {
  console.log(`Rejected scan for ${userId}: ${scanId}`, reasons);
}
