import { useMemo } from "react";
import { useTwinSphere } from "../context/useTwinSphere";
import { useTwinSphereHealthData } from "@/hooks/useTwinSphereHealthData";
import { differenceInDays } from "date-fns";

/**
 * TwinBaseline Interface
 * Tracks baseline values for the digital twin longitudinal learning
 * Uses ALL Health Data Management sources for comprehensive maturity
 */
export interface TwinBaseline {
  scanCount: number;
  daysSinceFirstScan: number;
  baselineConfidence: number;
  baselineHR: number | null;
  baselineSPO2: number | null;
  baselineBPSystolic: number | null;
  baselineHemoglobin: number | null;
  baselineGlucose: number | null;
  hasMinimumData: boolean;
  isLearning: boolean;
  maturityLabel: string;
  totalObservations: number;
  clinicalDataCount: number;
  diagnosticDataCount: number;
  prescreeningCount: number;
  vitalSignsCount: number;
  measurementsCount: number;
  emrBaselineCount: number;
  emrBaselineConfidence: number;
  scanBasedConfidence: number;
  clinicalContribution: number;
  diagnosticContribution: number;
  prescreeningContribution: number;
  vitalSignsContribution: number;
  measurementsContribution: number;
}

export function useTwinBaseline(): TwinBaseline {
  const { twinState, patientId } = useTwinSphere();
  const { observationCounts } = useTwinSphereHealthData(patientId || undefined);
  
  return useMemo(() => {
    const { vitals, biomarkers } = twinState;
    const realScanCount = observationCounts.aiScansCount;
    const daysSinceFirstScan = observationCounts.firstScanDate
      ? differenceInDays(new Date(), new Date(observationCounts.firstScanDate))
      : 0;
    
    // ALL Health Data Management sources
    const clinicalNotesCount = observationCounts.clinicalNotesCount;
    const diagnosesCount = observationCounts.diagnosesCount;
    const clinicalDataCount = clinicalNotesCount + diagnosesCount;
    const laboratoryResultsCount = observationCounts.laboratoryResultsCount;
    const bloodWorkCount = observationCounts.bloodWorkCount;
    const diagnosticDataCount = laboratoryResultsCount + bloodWorkCount;
    const prescreeningCount = observationCounts.healthPrescreeningCount;
    const vitalSignsCount = observationCounts.vitalSignsCount;
    const measurementsCount = observationCounts.measurementsCount;
    const emrBaselineCount = observationCounts.clinicalLabBaselineCount;
    const totalObservations = observationCounts.total;
    
    // Confidence contributions (100% total)
    const emrBaselineConfidence = Math.min(25, emrBaselineCount * 2.08);
    const scanBasedConfidence = Math.min(25, realScanCount * 0.5);
    const clinicalContribution = Math.min(15, (clinicalNotesCount * 1) + (diagnosesCount * 2));
    const diagnosticContribution = Math.min(15, (laboratoryResultsCount * 1.5) + (bloodWorkCount * 1.5));
    const prescreeningContribution = Math.min(10, prescreeningCount * 2);
    const vitalSignsContribution = Math.min(5, vitalSignsCount * 0.5);
    const measurementsContribution = Math.min(5, measurementsCount * 1);
    
    const baselineConfidence = Math.min(100, 
      emrBaselineConfidence + scanBasedConfidence + clinicalContribution + 
      diagnosticContribution + prescreeningContribution + vitalSignsContribution + measurementsContribution
    );
    
    const hasMinimumData = realScanCount >= 3 || totalObservations >= 5 || emrBaselineCount >= 3;
    const isLearning = baselineConfidence < 60;
    
    let maturityLabel = "Initializing";
    if (baselineConfidence >= 80) maturityLabel = "Well Established";
    else if (baselineConfidence >= 60) maturityLabel = "Building Confidence";
    else if (baselineConfidence >= 30) maturityLabel = "Still Learning";
    else if (baselineConfidence > 0) maturityLabel = "Getting Started";
    
    return {
      scanCount: realScanCount,
      daysSinceFirstScan,
      baselineConfidence,
      baselineHR: vitals.heartRate,
      baselineSPO2: vitals.spo2,
      baselineBPSystolic: vitals.bloodPressure?.systolic ?? null,
      baselineHemoglobin: biomarkers.hemoglobin,
      baselineGlucose: biomarkers.glucose,
      hasMinimumData,
      isLearning,
      maturityLabel,
      totalObservations,
      clinicalDataCount,
      diagnosticDataCount,
      prescreeningCount,
      vitalSignsCount,
      measurementsCount,
      emrBaselineCount,
      emrBaselineConfidence,
      scanBasedConfidence,
      clinicalContribution,
      diagnosticContribution,
      prescreeningContribution,
      vitalSignsContribution,
      measurementsContribution,
    };
  }, [twinState, observationCounts]);
}
