import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TwinState, createEmptyTwinState } from "../types/TwinState";
import { useTwinSphereModel } from "../hooks/useTwinSphereModel";
import { toast } from "sonner";
import { useAcuVitalDataStore } from "@/stores/acuVitalDataStore";
import { useAcuVitalDatabaseFallback } from "@/hooks/acuvital/useAcuVitalDatabaseFallback";

// AcuVital events for real-time sync
const ACUVITAL_EVENTS = {
  SCAN_COMPLETE: 'acuvital:v1:scan-complete',
  SCAN_FAILED: 'acuvital:v1:scan-failed',
  SQI_UPDATE: 'acuvital:v1:sqi-update',
};

// Health Data Management events for real-time sync
const HEALTH_DATA_EVENTS = {
  CLINICAL_UPDATED: 'forecura:clinical-data-updated',
  DIAGNOSTIC_UPDATED: 'forecura:diagnostic-data-updated',
  PRESCREENING_UPDATED: 'forecura:prescreening-updated',
  MEDICATION_UPDATED: 'forecura:medication-updated',
};

interface TwinContextValue {
  twinState: TwinState;
  patientId: string | null;
  setPatientId: (id: string | null) => void;
  refreshAll: () => Promise<void>;
  isClinician: boolean;
  setIsClinician: (value: boolean) => void;
  lastScanEvent: Date | null;
}

const TwinContext = createContext<TwinContextValue | undefined>(undefined);

export function TwinContextProvider({ children }: { children: React.ReactNode }) {
  const [patientId, setPatientId] = useState<string | null>(null);
  const [isClinician, setIsClinician] = useState(false);
  const [twinState, setTwinState] = useState<TwinState>(() => createEmptyTwinState(""));
  const [lastScanEvent, setLastScanEvent] = useState<Date | null>(null);
  const queryClient = useQueryClient();

  // Call hook unconditionally (React rules of hooks)
  // The hook itself handles errors internally via React Query
  const { model, isLoading: modelLoading, refetch: refetchModel } = useTwinSphereModel(patientId || undefined);

  // CRITICAL: Read from AcuVital application-level store (NOT direct DB calls)
  // This ensures TwinSphere displays the same values as AcuVital One
  const acuVitalStore = useAcuVitalDataStore();
  const latestScan = acuVitalStore.latestScan;
  
  // Derive vitals and biomarkers from the store
  const storeVitals = useMemo(() => {
    if (!latestScan || latestScan.userId !== patientId) return null;
    return latestScan.vitals;
  }, [latestScan, patientId]);
  
  const storeBiomarkers = useMemo(() => {
    if (!latestScan || latestScan.userId !== patientId) return null;
    return latestScan.biomarkers;
  }, [latestScan, patientId]);
  
  const storeSignalQuality = useMemo(() => {
    if (!latestScan || latestScan.userId !== patientId) return 0;
    return latestScan.signalQualityScore;
  }, [latestScan, patientId]);
  
  const storeLastUpdated = useMemo(() => {
    if (!latestScan || latestScan.userId !== patientId) return null;
    return latestScan.timestamp;
  }, [latestScan, patientId]);

  // DATABASE FALLBACK: Use the SHARED hook for consistent data with SpectraSense
  // This ensures both TwinSphere and SpectraSense read from the same cache
  const {
    vitals: dbFallbackVitals,
    biomarkers: dbFallbackBiomarkers,
    signalQuality: dbFallbackSignalQuality,
    timestamp: dbFallbackTimestamp,
    isLoading: dbFallbackLoading,
  } = useAcuVitalDatabaseFallback(patientId ?? undefined);

  // Fetch data source counts to determine if real data exists
  const { data: dataSourceCounts, refetch: refetchCounts } = useQuery({
    queryKey: ["twinsphere-data-counts-acuvital", patientId],
    queryFn: async () => {
      if (!patientId) return null;
      const [acuRes, vsRes, lrRes, hpRes, cnRes, dgRes] = await Promise.all([
        supabase.from("acuvital_scans").select("id", { count: "exact", head: true }).eq("user_id", patientId),
        supabase.from("vital_signs").select("id", { count: "exact", head: true }).eq("user_id", patientId),
        supabase.from("laboratory_results").select("id", { count: "exact", head: true }).eq("user_id", patientId),
        supabase.from("health_prescreening").select("id", { count: "exact", head: true }).eq("user_id", patientId),
        supabase.from("clinical_notes").select("id", { count: "exact", head: true }).eq("user_id", patientId),
        supabase.from("diagnoses").select("id", { count: "exact", head: true }).eq("user_id", patientId),
      ]);
      return {
        acuvitalCount: acuRes.count || 0,
        vitalSignsCount: vsRes.count || 0,
        labResultsCount: lrRes.count || 0,
        prescreeningCount: hpRes.count || 0,
        clinicalNotesCount: cnRes.count || 0,
        diagnosesCount: dgRes.count || 0,
        hasRealData: (acuRes.count || 0) > 0 || (vsRes.count || 0) > 0 || (lrRes.count || 0) > 0 || (hpRes.count || 0) > 0,
      };
    },
    enabled: !!patientId,
  });

  // Legacy biomarker query removed - now using shared database fallback hook
  const biomarkerData = null; // Placeholder for compatibility
  const refetchBiomarkers = () => {
    // Invalidate the shared fallback cache to trigger refetch
    queryClient.invalidateQueries({ queryKey: ["acuvital-db-fallback"] });
  };

  // Fetch Health Prescreening data
  const { data: prescreeningData, refetch: refetchPrescreening } = useQuery({
    queryKey: ["twinsphere-prescreening", patientId],
    queryFn: async () => {
      if (!patientId) return null;
      const { data, error } = await supabase
        .from("health_prescreening")
        .select("*")
        .eq("user_id", patientId)
        .order("screening_date", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!patientId,
  });

  // Fetch Clinical Lab Baseline data
  const { data: labBaselineData, refetch: refetchLabBaseline } = useQuery({
    queryKey: ["twinsphere-lab-baseline", patientId],
    queryFn: async () => {
      if (!patientId) return null;
      const { data, error } = await supabase
        .from("clinical_lab_baseline")
        .select("parameter, value, unit, test_date")
        .eq("user_id", patientId)
        .eq("is_valid", true);
      if (error) throw error;
      return data;
    },
    enabled: !!patientId,
  });

  // Build the twinState from available data
  // Priority: Zustand store > Database fallback (shared hook) > Legacy tables
  useEffect(() => {
    if (!patientId) {
      setTwinState(createEmptyTwinState(""));
      return;
    }

    // ============ VITALS: Zustand store > Shared DB fallback hook ============
    // The shared hook already normalizes keys to camelCase (heart_rate → heartRate)
    const effectiveVitals = storeVitals || dbFallbackVitals;
    const effectiveSignalQuality = storeSignalQuality || dbFallbackSignalQuality || 0;
    const effectiveLastUpdated = storeLastUpdated?.toISOString() || dbFallbackTimestamp?.toISOString() || null;

    // ============ BIOMARKERS: Zustand store > Shared DB fallback hook > Legacy ============
    // The shared hook already normalizes keys (hemoglobin, glucose, hba1c, cholesterol)
    const legacyBiomarkers = biomarkerData?.biomarkers 
      ? (typeof biomarkerData.biomarkers === 'object' ? biomarkerData.biomarkers as Record<string, any> : {})
      : {};
    
    const combinedBiomarkers = {
      hemoglobin: storeBiomarkers?.hemoglobin || dbFallbackBiomarkers?.hemoglobin || legacyBiomarkers?.hemoglobin || null,
      glucose: storeBiomarkers?.glucose || dbFallbackBiomarkers?.glucose || legacyBiomarkers?.blood_glucose || legacyBiomarkers?.glucose || null,
      hba1c: storeBiomarkers?.hba1c || dbFallbackBiomarkers?.hba1c || legacyBiomarkers?.hba1c || null,
      cholesterol: storeBiomarkers?.cholesterol || dbFallbackBiomarkers?.cholesterol || legacyBiomarkers?.total_cholesterol || legacyBiomarkers?.cholesterol || null,
      bilirubin: legacyBiomarkers?.bilirubin || null,
    };

    // Calculate biomarker confidence from available sources
    const biomarkerConfidence = storeSignalQuality 
      ? storeSignalQuality / 100 
      : dbFallbackSignalQuality ? dbFallbackSignalQuality / 100 : biomarkerData?.confidence_score || 0;

    // Determine data source for logging
    const vitalsSource = storeVitals ? 'zustand_store' : (dbFallbackVitals ? 'shared_db_fallback' : 'none');

    // Combine data sources into TwinState
    const newState: TwinState = {
      ...createEmptyTwinState(patientId),
      patientId,
      
      // From model - use safe property access
      modelId: model?.id || null,
      modelVersion: model?.model_version || null,
      modelConfidence: model?.model_confidence || 0,
      stabilityIndex: (model as any)?.stability_index || 0,
      lastCalibrated: effectiveLastUpdated,
      organSystems: {},
      
      // Vitals from effective source (store or shared DB fallback)
      vitals: effectiveVitals ? {
        heartRate: effectiveVitals.heartRate,
        spo2: effectiveVitals.spo2,
        bloodPressure: effectiveVitals.systolicBp && effectiveVitals.diastolicBp 
          ? { systolic: effectiveVitals.systolicBp, diastolic: effectiveVitals.diastolicBp }
          : null,
        respiratoryRate: effectiveVitals.respiratoryRate,
        hrv: effectiveVitals.hrv,
        temperature: effectiveVitals.temperature,
        confidence: effectiveSignalQuality ? effectiveSignalQuality / 100 : 0,
        lastUpdated: effectiveLastUpdated,
      } : createEmptyTwinState(patientId).vitals,
      
      // Biomarkers from combined sources
      biomarkers: {
        hemoglobin: combinedBiomarkers.hemoglobin,
        glucose: combinedBiomarkers.glucose,
        hba1c: combinedBiomarkers.hba1c,
        cholesterol: combinedBiomarkers.cholesterol,
        bilirubin: combinedBiomarkers.bilirubin,
        confidence: biomarkerConfidence,
        lastUpdated: effectiveLastUpdated || biomarkerData?.created_at || null,
      },
      
      // Data source info
      isLoading: modelLoading || dbFallbackLoading,
    };

    console.log('🔄 TwinSphere: Built state', {
      vitals: newState.vitals,
      biomarkers: newState.biomarkers,
      source: vitalsSource,
      hasDbFallback: !!dbFallbackVitals,
    });

    setTwinState(newState);
  }, [patientId, model, modelLoading, storeVitals, storeBiomarkers, storeSignalQuality, storeLastUpdated, biomarkerData, dataSourceCounts, labBaselineData, dbFallbackVitals, dbFallbackBiomarkers, dbFallbackSignalQuality, dbFallbackTimestamp, dbFallbackLoading]);

  // Event-driven real-time updates from AcuVital One scans
  useEffect(() => {
    const handleScanComplete = (event: CustomEvent) => {
      console.log('🔄 TwinSphere: AcuVital scan complete event received', event.detail);
      
      // Update last scan event timestamp
      setLastScanEvent(new Date());
      
      // Invalidate the SHARED fallback cache used by both TwinSphere and SpectraSense
      queryClient.invalidateQueries({ queryKey: ["acuvital-db-fallback"] });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-data-counts-acuvital"] });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-biomarkers"] });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-longitudinal-v2"] });
      
      // Trigger refresh of model
      refetchModel();
      
      // Show subtle toast notification
      toast.success('TwinSphere Updated', {
        description: 'New AcuVital scan data synchronized',
        duration: 3000,
      });
    };
    
    const handleScanFailed = (event: CustomEvent) => {
      console.warn('⚠️ TwinSphere: AcuVital scan failed event received', event.detail);
    };

    // Handle Health Data Management updates
    const handleHealthDataUpdate = (event: CustomEvent) => {
      console.log('🔄 TwinSphere: Health data update received', event.type, event.detail);
      
      // Invalidate relevant queries based on event type
      queryClient.invalidateQueries({ queryKey: ["twinsphere-prescreening"] });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-lab-baseline"] });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-data-counts-acuvital"] });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-biomarkers"] });
      queryClient.invalidateQueries({ queryKey: ["acuvital-db-fallback"] });
      
      // Trigger refresh of all data sources
      refetchPrescreening();
      refetchLabBaseline();
      refetchCounts();
      
      toast.success('TwinSphere Updated', {
        description: 'Health data changes synchronized',
        duration: 3000,
      });
    };
    
    // Add event listeners for AcuVital scans
    window.addEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete as EventListener);
    window.addEventListener(ACUVITAL_EVENTS.SCAN_FAILED, handleScanFailed as EventListener);
    
    // Add event listeners for all Health Data Management sources
    Object.values(HEALTH_DATA_EVENTS).forEach(eventType => {
      window.addEventListener(eventType, handleHealthDataUpdate as EventListener);
    });
    
    console.log('👂 TwinSphere: Listening for AcuVital and Health Data events');
    
    return () => {
      window.removeEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete as EventListener);
      window.removeEventListener(ACUVITAL_EVENTS.SCAN_FAILED, handleScanFailed as EventListener);
      
      Object.values(HEALTH_DATA_EVENTS).forEach(eventType => {
        window.removeEventListener(eventType, handleHealthDataUpdate as EventListener);
      });
    };
  }, [queryClient, refetchModel, refetchPrescreening, refetchLabBaseline, refetchCounts]);

  const refreshAll = useCallback(async () => {
    // Refresh all data sources - invalidate shared cache for vitals/biomarkers
    queryClient.invalidateQueries({ queryKey: ["acuvital-db-fallback"] });
    await Promise.all([
      refetchModel(),
      refetchPrescreening(),
      refetchLabBaseline(),
      refetchCounts(),
    ]);
  }, [queryClient, refetchModel, refetchPrescreening, refetchLabBaseline, refetchCounts]);

  const value = useMemo(
    () => ({
      twinState,
      patientId,
      setPatientId,
      refreshAll,
      isClinician,
      setIsClinician,
      lastScanEvent,
    }),
    [twinState, patientId, refreshAll, isClinician, lastScanEvent]
  );

  return (
    <TwinContext.Provider value={value}>
      {children}
    </TwinContext.Provider>
  );
}

export function useTwinContext() {
  const context = useContext(TwinContext);
  if (context === undefined) {
    console.error('❌ useTwinContext: Context is undefined. Component may be rendered outside TwinContextProvider tree.');
    throw new Error("useTwinContext must be used within TwinContextProvider");
  }
  return context;
}

export { TwinContext };
