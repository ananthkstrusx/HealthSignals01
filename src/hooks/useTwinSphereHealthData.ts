/**
 * VitalFusion AI v2.0 - TwinSphere Health Data Hook
 * Fetches real clinical data from Health Data Management tables
 * Updated to use new v2 schema for AI scans
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface ClinicalBloodWork {
  glucoseLevel: number | null;
  totalCholesterol: number | null;
  hdl: number | null;
  ldl: number | null;
  triglycerides: number | null;
  a1c: number | null;
  lastUpdated: string | null;
}

export interface ClinicalVitalSigns {
  heartRate: number | null;
  bloodPressureSystolic: number | null;
  bloodPressureDiastolic: number | null;
  respiratoryRate: number | null;
  oxygenSaturation: number | null;
  temperature: number | null;
  pulseRhythm: string | null;
  lastUpdated: string | null;
}

export interface ClinicalMeasurements {
  weight: number | null;
  height: number | null;
  bmi: number | null;
  bodyFatPercentage: number | null;
  waistCircumference: number | null;
  lastUpdated: string | null;
}

export interface HealthDataCoverage {
  bloodWork: number;
  vitalSigns: number;
  measurements: number;
  overall: number;
}

export interface ObservationCounts {
  bloodWorkCount: number;
  vitalSignsCount: number;
  measurementsCount: number;
  aiScansCount: number;
  clinicalNotesCount: number;
  diagnosesCount: number;
  laboratoryResultsCount: number;
  healthPrescreeningCount: number;
  clinicalLabBaselineCount: number;
  total: number;
  firstScanDate: string | null;
}

export interface TwinSphereHealthData {
  bloodWork: ClinicalBloodWork;
  vitalSigns: ClinicalVitalSigns;
  measurements: ClinicalMeasurements;
  coverage: HealthDataCoverage;
  observationCounts: ObservationCounts;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useTwinSphereHealthData(patientId?: string): TwinSphereHealthData {
  const { user } = useAuth();
  const targetUserId = patientId || user?.id;

  // Fetch latest blood work
  const { data: bloodWorkData, isLoading: bloodWorkLoading, refetch: refetchBloodWork } = useQuery({
    queryKey: ["twinsphere-blood-work", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return null;
      const { data, error } = await supabase
        .from("blood_work")
        .select("*")
        .eq("user_id", targetUserId)
        .order("date", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!targetUserId,
  });

  // Fetch latest vital signs
  const { data: vitalSignsData, isLoading: vitalSignsLoading, refetch: refetchVitalSigns } = useQuery({
    queryKey: ["twinsphere-vital-signs", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return null;
      const { data, error } = await supabase
        .from("vital_signs")
        .select("*")
        .eq("user_id", targetUserId)
        .order("date", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!targetUserId,
  });

  // Fetch latest body measurements
  const { data: measurementsData, isLoading: measurementsLoading, refetch: refetchMeasurements } = useQuery({
    queryKey: ["twinsphere-measurements", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return null;
      const { data, error } = await supabase
        .from("body_measurements")
        .select("*")
        .eq("user_id", targetUserId)
        .order("date", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!targetUserId,
  });

  // Fetch observation counts (last 30 days)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: bloodWorkCount } = useQuery({
    queryKey: ["twinsphere-blood-work-count", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return 0;
      const { count, error } = await supabase
        .from("blood_work")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId)
        .gte("date", thirtyDaysAgo);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!targetUserId,
  });

  const { data: vitalSignsCount } = useQuery({
    queryKey: ["twinsphere-vital-signs-count", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return 0;
      const { count, error } = await supabase
        .from("vital_signs")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId)
        .gte("date", thirtyDaysAgo);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!targetUserId,
  });

  const { data: measurementsCount } = useQuery({
    queryKey: ["twinsphere-measurements-count", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return 0;
      const { count, error } = await supabase
        .from("body_measurements")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId)
        .gte("date", thirtyDaysAgo);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!targetUserId,
  });

  // Fetch AI scans from NEW v2 schema
  const { data: aiScansData } = useQuery({
    queryKey: ["twinsphere-ai-scans-v2", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return { count: 0, firstDate: null };
      const { count, error } = await supabase
        .from("acuvital_scans")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId);
      if (error) return { count: 0, firstDate: null };
      
      // Get first scan date
      const { data: firstScan } = await supabase
        .from("acuvital_scans")
        .select("created_at")
        .eq("user_id", targetUserId)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      
      return { count: count || 0, firstDate: firstScan?.created_at || null };
    },
    enabled: !!targetUserId,
  });

  // Fetch Clinical Notes count
  const { data: clinicalNotesCount } = useQuery({
    queryKey: ["twinsphere-clinical-notes-count", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return 0;
      const { count, error } = await supabase
        .from("clinical_notes")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId);
      if (error) return 0;
      return count || 0;
    },
    enabled: !!targetUserId,
  });

  // Fetch Diagnoses count
  const { data: diagnosesCount } = useQuery({
    queryKey: ["twinsphere-diagnoses-count", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return 0;
      const { count, error } = await supabase
        .from("diagnoses")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId);
      if (error) return 0;
      return count || 0;
    },
    enabled: !!targetUserId,
  });

  // Fetch Laboratory Results count
  const { data: laboratoryResultsCount } = useQuery({
    queryKey: ["twinsphere-lab-results-count", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return 0;
      const { count, error } = await supabase
        .from("laboratory_results")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId);
      if (error) return 0;
      return count || 0;
    },
    enabled: !!targetUserId,
  });

  // Fetch Health Prescreening count
  const { data: healthPrescreeningCount } = useQuery({
    queryKey: ["twinsphere-prescreening-count", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return 0;
      const { count, error } = await supabase
        .from("health_prescreening")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId);
      if (error) return 0;
      return count || 0;
    },
    enabled: !!targetUserId,
  });

  // Fetch Clinical Lab Baseline count
  const { data: clinicalLabBaselineCount } = useQuery({
    queryKey: ["twinsphere-clinical-lab-baseline-count", targetUserId],
    queryFn: async () => {
      if (!targetUserId) return 0;
      const { count, error } = await supabase
        .from("clinical_lab_baseline")
        .select("*", { count: "exact", head: true })
        .eq("user_id", targetUserId)
        .eq("is_valid", true);
      if (error) return 0;
      return count || 0;
    },
    enabled: !!targetUserId,
  });

  // Calculate coverage
  const calculateCoverage = (count: number, expectedPerDay: number = 1): number => {
    const expectedTotal = 30 * expectedPerDay;
    return Math.min(100, Math.round((count / expectedTotal) * 100));
  };

  const bloodWork: ClinicalBloodWork = {
    glucoseLevel: bloodWorkData?.glucose_level ?? null,
    totalCholesterol: bloodWorkData?.total_cholesterol ?? null,
    hdl: bloodWorkData?.hdl ?? null,
    ldl: bloodWorkData?.ldl ?? null,
    triglycerides: bloodWorkData?.triglycerides ?? null,
    a1c: bloodWorkData?.a1c ?? null,
    lastUpdated: bloodWorkData?.date ?? null,
  };

  const vitalSigns: ClinicalVitalSigns = {
    heartRate: vitalSignsData?.heart_rate ?? null,
    bloodPressureSystolic: vitalSignsData?.blood_pressure_systolic ?? null,
    bloodPressureDiastolic: vitalSignsData?.blood_pressure_diastolic ?? null,
    respiratoryRate: vitalSignsData?.respiratory_rate ?? null,
    oxygenSaturation: vitalSignsData?.oxygen_saturation ?? null,
    temperature: vitalSignsData?.temperature ?? null,
    pulseRhythm: vitalSignsData?.pulse_rhythm ?? null,
    lastUpdated: vitalSignsData?.date ?? null,
  };

  const measurements: ClinicalMeasurements = {
    weight: measurementsData?.weight ?? null,
    height: measurementsData?.height ?? null,
    bmi: measurementsData?.bmi ?? null,
    bodyFatPercentage: measurementsData?.body_fat_percentage ?? null,
    waistCircumference: measurementsData?.waist_circumference ?? null,
    lastUpdated: measurementsData?.date ?? null,
  };

  const bloodWorkCov = calculateCoverage(bloodWorkCount || 0, 0.1);
  const vitalSignsCov = calculateCoverage(vitalSignsCount || 0, 0.5);
  const measurementsCov = calculateCoverage(measurementsCount || 0, 0.25);

  const coverage: HealthDataCoverage = {
    bloodWork: bloodWorkCov,
    vitalSigns: vitalSignsCov,
    measurements: measurementsCov,
    overall: Math.round((bloodWorkCov + vitalSignsCov + measurementsCov) / 3),
  };

  const observationCounts: ObservationCounts = {
    bloodWorkCount: bloodWorkCount || 0,
    vitalSignsCount: vitalSignsCount || 0,
    measurementsCount: measurementsCount || 0,
    aiScansCount: aiScansData?.count || 0,
    clinicalNotesCount: clinicalNotesCount || 0,
    diagnosesCount: diagnosesCount || 0,
    laboratoryResultsCount: laboratoryResultsCount || 0,
    healthPrescreeningCount: healthPrescreeningCount || 0,
    clinicalLabBaselineCount: clinicalLabBaselineCount || 0,
    total: (bloodWorkCount || 0) + (vitalSignsCount || 0) + (measurementsCount || 0) + 
           (aiScansData?.count || 0) + (clinicalNotesCount || 0) + (diagnosesCount || 0) + 
           (laboratoryResultsCount || 0) + (healthPrescreeningCount || 0) + (clinicalLabBaselineCount || 0),
    firstScanDate: aiScansData?.firstDate || null,
  };

  const refetch = () => {
    refetchBloodWork();
    refetchVitalSigns();
    refetchMeasurements();
  };

  return {
    bloodWork,
    vitalSigns,
    measurements,
    coverage,
    observationCounts,
    isLoading: bloodWorkLoading || vitalSignsLoading || measurementsLoading,
    error: null,
    refetch,
  };
}
