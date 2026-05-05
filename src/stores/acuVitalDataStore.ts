/**
 * AcuVital One Shared Data Store
 * 
 * Central application-level store for AcuVital scan results.
 * TwinSphere and other consumers read from this store instead of making direct DB calls.
 * 
 * Flow:
 * 1. AcuVital One pipeline completes → populates this store
 * 2. TwinSphere reads from this store (no DB queries for vitals)
 * 3. Store persists across navigation within the session (via sessionStorage)
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface AcuVitalVitalsData {
  heartRate: number | null;
  systolicBp: number | null;
  diastolicBp: number | null;
  spo2: number | null;
  respiratoryRate: number | null;
  hrv: number | null;
  temperature: number | null;
}

export interface AcuVitalBiomarkersData {
  hemoglobin: number | null;
  glucose: number | null;
  hba1c: number | null;
  cholesterol: number | null;
}

/** CGL-Lite metadata attached to enhanced scans */
export interface CGLScanMetadata {
  mode: 'uncalibrated_enhanced' | 'uncalibrated_raw';
  coeffVersion: string;
  configVersion: string;
  adjustmentApplied: boolean;
}

/** Screening result summary for downstream UI consumption */
export interface ScreeningResultSummary {
  confidence: number;
  confidenceGate: 'reject' | 'soft' | 'full';
  populationRisk: string;
  anomalyFlag: boolean;
  anomalySeverity?: string;
  anomalyType?: string;
  finalPriority: string;
  finalReason?: string;
  actionRecommendation?: string;
  daclContext?: {
    baseRisk: string;
    adjustedRisk: string;
    bmiContext: string;
    priorsApplied: string[];
    amplificationCapped: boolean;
  };
}

/** NCE features extracted from SpectraSense scan (privacy-safe numeric only) */
export interface NCEScanFeatures {
  faceInput?: import('@/services/nce/nceTypes').FaceLandmarkInput;
  eyeInput?: import('@/services/nce/nceTypes').EyeTrackingInput;
}

export interface AcuVitalScanRecord {
  scanId: string;
  userId: string;
  timestamp: Date;
  signalQualityScore: number;
  /** Adjusted vitals (or raw if no overlay applied) — used by downstream consumers */
  vitals: AcuVitalVitalsData;
  /** Adjusted biomarkers (or raw if no overlay applied) */
  biomarkers: AcuVitalBiomarkersData;
  /** Original raw vitals before CGL overlay (for transparency/debugging) */
  rawVitals?: AcuVitalVitalsData;
  /** Original raw biomarkers before CGL overlay */
  rawBiomarkers?: AcuVitalBiomarkersData;
  /** CGL-Lite overlay metadata */
  cglMetadata?: CGLScanMetadata;
  /** PSL + IADL screening result */
  screeningResult?: ScreeningResultSummary;
  /** NCE face/eye features extracted from SpectraSense OD signals */
  nceFeatures?: NCEScanFeatures;
  source: 'acuvital_one';
}

interface AcuVitalDataState {
  // Latest scan data (populated by AcuVital One pipeline)
  latestScan: AcuVitalScanRecord | null;
  
  // Historical scans (last 5)
  scanHistory: AcuVitalScanRecord[];
  
  // v8.0.0: Track if a scan is currently in progress (cleared state awaiting new results)
  isScanInProgress: boolean;
  
  // Actions
  setLatestScan: (scan: AcuVitalScanRecord) => void;
  clearData: () => void;
  setScanInProgress: (inProgress: boolean) => void;
  
  // Accessors for TwinSphere
  getVitals: () => AcuVitalVitalsData | null;
  getBiomarkers: () => AcuVitalBiomarkersData | null;
  getSignalQuality: () => number;
  getLastUpdated: () => Date | null;
}

const MAX_HISTORY = 5;

// Custom storage to handle Date serialization
const dateReviver = (key: string, value: any) => {
  if (key === 'timestamp' && typeof value === 'string') {
    return new Date(value);
  }
  return value;
};

export const useAcuVitalDataStore = create<AcuVitalDataState>()(
  persist(
    (set, get) => ({
      latestScan: null,
      scanHistory: [],
      isScanInProgress: false,
      
      setLatestScan: (scan) => set((state) => {
        console.log('📊 AcuVital Store: Setting latest scan', {
          scanId: scan.scanId,
          vitals: scan.vitals,
          biomarkers: scan.biomarkers,
        });
        return {
          latestScan: scan,
          scanHistory: [scan, ...state.scanHistory].slice(0, MAX_HISTORY),
          isScanInProgress: false, // Scan complete - no longer in progress
        };
      }),
      
      clearData: () => set({
        latestScan: null,
        scanHistory: [],
        isScanInProgress: true, // v8.0.0: Mark as in progress when cleared at scan start
      }),
      
      setScanInProgress: (inProgress: boolean) => set({
        isScanInProgress: inProgress,
      }),
      
      getVitals: () => get().latestScan?.vitals ?? null,
      
      getBiomarkers: () => get().latestScan?.biomarkers ?? null,
      
      getSignalQuality: () => get().latestScan?.signalQualityScore ?? 0,
      
      getLastUpdated: () => get().latestScan?.timestamp ?? null,
    }),
    {
      name: 'acuvital-scan-storage',
      storage: createJSONStorage(() => sessionStorage, {
        reviver: dateReviver,
      }),
      partialize: (state) => ({
        latestScan: state.latestScan,
        scanHistory: state.scanHistory,
      }),
    }
  )
);

/**
 * Helper to populate the store from AcuVital pipeline output
 */
export function populateAcuVitalStore(
  scanId: string,
  userId: string,
  vitals: Record<string, any>,
  biomarkers: Record<string, any>,
  signalQualityScore: number,
  /** Optional: raw vitals before CGL overlay */
  rawVitalsInput?: Record<string, any>,
  /** Optional: raw biomarkers before CGL overlay */
  rawBiomarkersInput?: Record<string, any>,
  /** Optional: CGL-Lite metadata */
  cglMetadata?: CGLScanMetadata,
  /** Optional: Screening result summary */
  screeningResult?: ScreeningResultSummary,
  /** Optional: NCE face/eye features from SpectraSense */
  nceFeatures?: NCEScanFeatures
) {
  const mapVitals = (src: Record<string, any>): AcuVitalVitalsData => ({
    heartRate: src.heart_rate ?? src.heartRate ?? null,
    systolicBp: src.systolic_bp ?? src.systolicBp ?? null,
    diastolicBp: src.diastolic_bp ?? src.diastolicBp ?? null,
    spo2: src.spo2 ?? null,
    respiratoryRate: src.respiratory_rate ?? src.respiratoryRate ?? null,
    hrv: src.hrv ?? src.hrv_sdnn ?? src.hrv_rmssd ?? null,
    temperature: src.temperature ?? null,
  });

  const mapBiomarkers = (src: Record<string, any>): AcuVitalBiomarkersData => ({
    hemoglobin: src.hemoglobin ?? null,
    glucose: src.glucose ?? null,
    hba1c: src.hba1c ?? null,
    cholesterol: src.cholesterol ?? src.cholesterol_total ?? null,
  });

  const scan: AcuVitalScanRecord = {
    scanId,
    userId,
    timestamp: new Date(),
    signalQualityScore,
    source: 'acuvital_one',
    vitals: mapVitals(vitals),
    biomarkers: mapBiomarkers(biomarkers),
    rawVitals: rawVitalsInput ? mapVitals(rawVitalsInput) : undefined,
    rawBiomarkers: rawBiomarkersInput ? mapBiomarkers(rawBiomarkersInput) : undefined,
    cglMetadata: cglMetadata ?? undefined,
    screeningResult: screeningResult ?? undefined,
    nceFeatures: nceFeatures ?? undefined,
  };
  
  useAcuVitalDataStore.getState().setLatestScan(scan);
  
  console.log('📊 AcuVital Store: Populated with scan data', {
    scanId,
    vitals: scan.vitals,
    biomarkers: scan.biomarkers,
    cglMode: cglMetadata?.mode ?? 'none',
    screening: screeningResult?.finalPriority ?? 'none',
    signalQuality: signalQualityScore,
  });
}
