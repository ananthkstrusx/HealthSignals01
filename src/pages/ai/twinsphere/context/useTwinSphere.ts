import { useCallback, useMemo } from "react";
import { useTwinContext } from "./TwinContext";
import { TwinState } from "../types/TwinState";

// Calculate health score from vitals (not organ systems)
function calculateVitalsBasedHealthScore(
  vitals: TwinState['vitals'],
  biomarkers: TwinState['biomarkers']
): number | null {
  const scores: number[] = [];
  
  // Heart Rate Score (60-80 optimal, allow 50-100 range)
  if (vitals.heartRate !== null && vitals.heartRate > 0) {
    const hrOptimal = 70;
    const hrDev = Math.abs(vitals.heartRate - hrOptimal);
    const hrScore = Math.max(0, 100 - hrDev * 2);
    scores.push(hrScore);
  }
  
  // Blood Pressure Score (120/80 optimal)
  if (vitals.bloodPressure) {
    const bp = vitals.bloodPressure;
    const systolic = typeof bp === 'object' ? (bp as any).systolic : null;
    const diastolic = typeof bp === 'object' ? (bp as any).diastolic : null;
    
    if (systolic && diastolic) {
      const sbpDev = Math.abs(systolic - 120) / 40;
      const dbpDev = Math.abs(diastolic - 80) / 30;
      const bpScore = Math.max(0, 100 - (sbpDev + dbpDev) * 40);
      scores.push(bpScore);
    }
  }
  
  // SpO2 Score (>95% optimal)
  if (vitals.spo2 !== null && vitals.spo2 > 0) {
    const spo2Score = vitals.spo2 >= 95 ? 95 + (vitals.spo2 - 95) : vitals.spo2 * 0.9;
    scores.push(Math.min(100, spo2Score));
  }
  
  // HRV Score (higher = better, 40-80 range optimal)
  if (vitals.hrv !== null && vitals.hrv > 0) {
    const hrvScore = Math.min(100, vitals.hrv * 1.2);
    scores.push(hrvScore);
  }
  
  // Hemoglobin Score (12-16 optimal range)
  if (biomarkers.hemoglobin !== null && biomarkers.hemoglobin > 0) {
    const hbOptimal = 14;
    const hbDev = Math.abs(biomarkers.hemoglobin - hbOptimal);
    const hbScore = Math.max(0, 100 - hbDev * 10);
    scores.push(hbScore);
  }
  
  if (scores.length === 0) return null;
  
  return scores.reduce((sum, s) => sum + s, 0) / scores.length;
}

// Hook for consuming TwinSphere state in panel components
export function useTwinSphere() {
  const { twinState, patientId, setPatientId, refreshAll, isClinician, setIsClinician } = useTwinContext();

  const getOrganScore = useCallback((systemName: string): number | null => {
    const system = twinState.organSystems[systemName];
    return system?.score ?? null;
  }, [twinState.organSystems]);

  const getOrganStatus = useCallback((systemName: string): 'healthy' | 'warning' | 'critical' | null => {
    const system = twinState.organSystems[systemName];
    return system?.status ?? null;
  }, [twinState.organSystems]);

  const getHighRiskPredictions = useCallback((threshold: number = 50): TwinState['predictions'] => {
    return twinState.predictions.filter(p => p.riskScore >= threshold);
  }, [twinState.predictions]);

  const getPendingSimulations = useCallback((): TwinState['simulations'] => {
    return twinState.simulations.filter(s => s.status === 'pending' || s.status === 'running');
  }, [twinState.simulations]);

  const hasModel = twinState.modelId !== null;
  const isReady = !twinState.isLoading && hasModel;

  // Check if we have real data from vitals/biomarkers
  const hasRealOrganData = useMemo(() => {
    if (!twinState.vitals || !twinState.biomarkers) return false;
    
    const hasRealVitals = twinState.vitals.lastUpdated !== null && 
      (twinState.vitals.heartRate !== null || twinState.vitals.spo2 !== null);
    const hasRealBiomarkers = twinState.biomarkers.lastUpdated !== null &&
      (twinState.biomarkers.hemoglobin !== null || twinState.biomarkers.glucose !== null);
    
    return hasRealVitals || hasRealBiomarkers;
  }, [twinState.vitals, twinState.biomarkers]);

  // Calculate health score from VITALS, not organ systems
  const healthScore = useMemo(() => {
    if (!hasRealOrganData) return null;
    return calculateVitalsBasedHealthScore(twinState.vitals, twinState.biomarkers);
  }, [twinState.vitals, twinState.biomarkers, hasRealOrganData]);

  // Calculate stability index from HRV and vitals variance
  const stabilityIndex = useMemo(() => {
    if (!hasRealOrganData) return null;
    
    // Use HRV as primary stability indicator
    if (twinState.vitals.hrv !== null && twinState.vitals.hrv > 0) {
      return Math.min(100, twinState.vitals.hrv * 1.2);
    }
    
    // Fallback to organ system average if available
    const systems = Object.values(twinState.organSystems);
    if (systems.length > 0) {
      return systems.reduce((sum, s) => sum + (s.score || 0), 0) / systems.length;
    }
    
    return null;
  }, [twinState.vitals.hrv, twinState.organSystems, hasRealOrganData]);

  // Model confidence from vitals confidence score
  const modelConfidence = useMemo(() => {
    if (!hasRealOrganData) return null;
    return twinState.vitals.confidence || twinState.biomarkers.confidence || twinState.modelConfidence || null;
  }, [twinState.vitals.confidence, twinState.biomarkers.confidence, twinState.modelConfidence, hasRealOrganData]);

  return {
    twinState,
    patientId,
    setPatientId,
    refreshAll,
    isClinician,
    setIsClinician,
    
    // Computed values
    hasModel,
    isReady,
    hasRealOrganData,
    stabilityIndex,
    modelConfidence,
    healthScore,
    
    // Helper functions
    getOrganScore,
    getOrganStatus,
    getHighRiskPredictions,
    getPendingSimulations,
    
    // Loading & error states
    isLoading: twinState.isLoading,
    error: twinState.error,
  };
}
