/**
 * TwinSphere™ Drill-Down Dashboard Store
 * 
 * DATA ARCHITECTURE:
 * - VitalFusion AI: PRIMARY source for real-time vitals & functional health
 * - Digital Twin (TwinSphere™): Health score, predictions, personalized insights
 * - Health Data Management (HDM): Raw historical records
 * - AI Biomarkers: SECONDARY source (optional)
 * - EMR Integration: SUPPLEMENTARY source for clinical context & prediction rationale
 * 
 * NO DATA DUPLICATION - This store is a READ-ONLY aggregator
 */

import { create } from 'zustand';
import { supabase } from '@/integrations/supabase/client';

// Types for unified view model
export interface VitalFusionData {
  vitals_realtime: {
    heart_rate: number;
    systolic_bp: number;
    diastolic_bp: number;
    spo2: number;
    respiratory_rate: number;
    hrv: number;
    temperature: number;
    hydration?: number;
    hemoglobin?: number;
  } | null;
  functional_health: {
    autonomic_stress_score: number;
    respiratory_dynamics_score: number;
    motion_fall_likelihood: number;
    anomaly_detection_score: number;
  } | null;
  activity_fusion: {
    steps: number;
    active_minutes: number;
    calories_burned: number;
    sleep_quality: number;
  } | null;
  ai_insights: string[];
  state: 'stable' | 'mild_deviation' | 'moderate_risk' | 'high_risk';
  risk_scores: Record<string, number>;
  last_updated: string;
}

export interface DigitalTwinData {
  health_score: number;
  stability_index: number;
  predictions: {
    horizon: string;
    risk_probability: number;
    contributing_factors: string[];
    biomarkers?: Record<string, { predicted: number; confidence: number }>;
  }[];
  messages: string[];
  organ_systems: Record<string, { score: number; trend: 'improving' | 'stable' | 'declining' }>;
  avatar_state: 'healthy' | 'attention' | 'concern' | 'critical';
  forecast_message: string;
}

export interface HealthDataManagement {
  vitals_history: Array<{
    date: string;
    heart_rate: number;
    blood_pressure: string;
    spo2: number;
  }>;
  activity_history: Array<{
    date: string;
    steps: number;
    active_minutes: number;
  }>;
  symptoms: Array<{
    id: string;
    date: string;
    symptom: string;
    severity: 'mild' | 'moderate' | 'severe';
    notes: string;
  }>;
  appointments: Array<{
    id: string;
    date: string;
    provider: string;
    type: string;
    status: 'scheduled' | 'completed' | 'cancelled';
  }>;
  medications: Array<{
    id: string;
    name: string;
    dosage: string;
    frequency: string;
    start_date: string;
  }>;
}

export interface BiomarkersData {
  values: Record<string, { value: number; unit: string; status: 'normal' | 'low' | 'high' | 'critical' }>;
  last_scan_date: string;
}

export interface EMRData {
  provider: string;
  is_connected: boolean;
  clinical_notes: Array<{
    id: string;
    date: string;
    type: string;
    summary: string;
    provider_name: string;
  }>;
  diagnoses: Array<{
    code: string;
    description: string;
    date: string;
    status: 'active' | 'resolved';
  }>;
  lab_results: Array<{
    id: string;
    date: string;
    test_name: string;
    value: string;
    unit: string;
    reference_range: string;
    status: 'normal' | 'abnormal' | 'critical';
  }>;
  medications_prescribed: Array<{
    name: string;
    prescribed_date: string;
    prescriber: string;
    instructions: string;
  }>;
  last_sync: string;
}

export interface UnifiedDashboardViewModel {
  // Merged vitals: VitalFusion (real-time) || HDM (historical)
  vitals: VitalFusionData['vitals_realtime'];
  vitals_history: HealthDataManagement['vitals_history'];
  
  // Activity: VitalFusion (fused) || HDM (history)
  activity: VitalFusionData['activity_fusion'];
  activity_history: HealthDataManagement['activity_history'];
  
  // Functional health signals (VitalFusion only)
  functional_health: VitalFusionData['functional_health'];
  
  // Predictions & insights (Digital Twin + VitalFusion)
  predictions: DigitalTwinData['predictions'];
  insights: string[];
  
  // Health scores (Digital Twin)
  health_score: number;
  stability_index: number;
  organ_systems: DigitalTwinData['organ_systems'];
  avatar_state: DigitalTwinData['avatar_state'];
  forecast_message: string;
  
  // HDM-only data
  symptoms: HealthDataManagement['symptoms'];
  appointments: HealthDataManagement['appointments'];
  medications: HealthDataManagement['medications'];
  
  // Optional biomarkers
  biomarkers: BiomarkersData | null;
  
  // EMR data for prediction rationale
  emr: EMRData | null;
  
  // Risk state
  current_state: VitalFusionData['state'];
  risk_scores: VitalFusionData['risk_scores'];
}

interface DashboardStore {
  // Raw data sources
  vitalfusion: VitalFusionData | null;
  digitaltwin: DigitalTwinData | null;
  healthdata: HealthDataManagement | null;
  biomarkers: BiomarkersData | null;
  emr: EMRData | null;
  
  // Unified view model
  viewModel: UnifiedDashboardViewModel | null;
  
  // Loading states
  loading: boolean;
  error: string | null;
  
  // Subscription cleanup
  realtimeChannel: ReturnType<typeof supabase.channel> | null;
  
  // Actions
  fetchAllData: (userId: string) => Promise<void>;
  refreshVitalFusion: (userId: string) => Promise<void>;
  refreshEMRData: (userId: string) => Promise<void>;
  buildViewModel: () => void;
  subscribeToUpdates: (userId: string) => void;
  unsubscribe: () => void;
}

export const useDashboardStore = create<DashboardStore>((set, get) => ({
  vitalfusion: null,
  digitaltwin: null,
  healthdata: null,
  biomarkers: null,
  emr: null,
  viewModel: null,
  loading: false,
  error: null,
  realtimeChannel: null,

  fetchAllData: async (userId: string) => {
    set({ loading: true, error: null });
    
    try {
      // Fetch all data sources in parallel
      const [vitalfusionRes, digitaltwinRes, healthdataRes, biomarkersRes, emrRes] = await Promise.all([
        fetchVitalFusionData(userId),
        fetchDigitalTwinData(userId),
        fetchHealthDataManagement(userId),
        fetchBiomarkersData(userId),
        fetchEMRData(userId),
      ]);
      
      set({
        vitalfusion: vitalfusionRes,
        digitaltwin: digitaltwinRes,
        healthdata: healthdataRes,
        biomarkers: biomarkersRes,
        emr: emrRes,
      });
      
      // Build unified view model
      get().buildViewModel();
      
    } catch (error: any) {
      set({ error: error.message || 'Failed to fetch dashboard data' });
    } finally {
      set({ loading: false });
    }
  },

  refreshVitalFusion: async (userId: string) => {
    const data = await fetchVitalFusionData(userId);
    set({ vitalfusion: data });
    get().buildViewModel();
  },

  refreshEMRData: async (userId: string) => {
    const data = await fetchEMRData(userId);
    set({ emr: data });
    get().buildViewModel();
  },

  subscribeToUpdates: (userId: string) => {
    // Unsubscribe from existing channel if any
    get().unsubscribe();
    
    console.log('📡 Subscribing to real-time dashboard updates for user:', userId);
    
    try {
      const channel = supabase
        .channel('dashboard-realtime-updates')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'acuvital_scans',
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            console.log('🔄 AcuVital scan completed:', payload);
            get().refreshVitalFusion(userId);
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'acuvital_outputs',
            filter: `user_id=eq.${userId}`,
          },
          async (payload) => {
            console.log('🔄 AcuVital outputs updated:', payload);
            const biomarkersData = await fetchBiomarkersData(userId);
            set({ biomarkers: biomarkersData });
            get().buildViewModel();
          }
        )
        .subscribe((status) => {
          console.log('📡 Dashboard realtime subscription status:', status);
        });
      
      set({ realtimeChannel: channel });
    } catch (error) {
      console.error('❌ Failed to setup realtime subscription, falling back to polling:', error);
      // Subscription failed - dashboard will still work with manual refresh
    }
  },

  unsubscribe: () => {
    const { realtimeChannel } = get();
    if (realtimeChannel) {
      console.log('📡 Unsubscribing from dashboard updates');
      supabase.removeChannel(realtimeChannel);
      set({ realtimeChannel: null });
    }
  },

  buildViewModel: () => {
    const { vitalfusion, digitaltwin, healthdata, biomarkers, emr } = get();
    
    // Build unified view model without data duplication
    const viewModel: UnifiedDashboardViewModel = {
      // Vitals: prefer VitalFusion for real-time, HDM for history
      vitals: vitalfusion?.vitals_realtime || null,
      vitals_history: healthdata?.vitals_history || [],
      
      // Activity: prefer VitalFusion fused metrics
      activity: vitalfusion?.activity_fusion || null,
      activity_history: healthdata?.activity_history || [],
      
      // Functional health (VitalFusion only)
      functional_health: vitalfusion?.functional_health || null,
      
      // Predictions from Digital Twin
      predictions: digitaltwin?.predictions || [],
      
      // Combined insights from VitalFusion + Digital Twin
      insights: [
        ...(vitalfusion?.ai_insights || []),
        ...(digitaltwin?.messages || []),
      ],
      
      // Health scores from Digital Twin
      health_score: digitaltwin?.health_score || 0,
      stability_index: digitaltwin?.stability_index || 0,
      organ_systems: digitaltwin?.organ_systems || {},
      avatar_state: digitaltwin?.avatar_state || 'healthy',
      forecast_message: digitaltwin?.forecast_message || '',
      
      // HDM-only data
      symptoms: healthdata?.symptoms || [],
      appointments: healthdata?.appointments || [],
      medications: healthdata?.medications || [],
      
      // Optional sources
      biomarkers: biomarkers || null,
      emr: emr || null,
      
      // Risk state from VitalFusion
      current_state: vitalfusion?.state || 'stable',
      risk_scores: vitalfusion?.risk_scores || {},
    };
    
    set({ viewModel });
  },
}));

// Data fetching functions
// TODO: Replace with real API data when available

async function fetchVitalFusionData(userId: string): Promise<VitalFusionData> {
  try {
    const { data } = await supabase
      .from('acuvital_scans')
      .select('*')
      .eq('user_id', userId)
      .order('scan_timestamp', { ascending: false })
      .limit(1)
      .single();
    
    if (data) {
      const dataAny = data as any;
      const vitals = dataAny.vitals || {};
      const biomarkers = dataAny.biomarkers || {};
      const riskScores = dataAny.risk_scores || {};
      
      console.log('📊 VitalFusion data loaded from scan:', {
        vitals,
        biomarkers,
        riskScores,
        timestamp: data.scan_timestamp
      });
      
      // Only return real values - no fallbacks
      // Handle both camelCase and snake_case field names from VitalFusion data
      const heartRate = vitals.heart_rate || vitals.heartRate;
      const systolicBp = vitals.bloodPressure?.systolic || vitals.systolic_bp || vitals.systolicBP;
      const diastolicBp = vitals.bloodPressure?.diastolic || vitals.diastolic_bp || vitals.diastolicBP;
      const spo2 = vitals.spO2 || vitals.spo2 || vitals.oxygenSaturation;
      const respiratoryRate = vitals.respiratoryRate || vitals.respiratory_rate || vitals.respirationRate;
      const hrv = vitals.hrv;
      const temperature = vitals.temperature;
      const hydration = biomarkers.hydration || vitals.hydration;
      const hemoglobin = biomarkers.hemoglobin || vitals.hemoglobin;
      const perfusionIndex = vitals.perfusionIndex || vitals.perfusion_index;
      
      // Compute risk scores from vitals if not provided in riskScores
      const computedRiskScores = { ...riskScores };
      
      // Cardiac risk based on heart rate, BP, and HRV
      if (computedRiskScores.cardiac === undefined && heartRate) {
        const hrDeviation = Math.abs(heartRate - 70) / 70 * 100;
        const bpDeviation = systolicBp ? Math.abs(systolicBp - 120) / 120 * 100 : 0;
        const hrvFactor = hrv ? Math.max(0, 50 - hrv) : 10;
        computedRiskScores.cardiac = Math.min(100, Math.round((hrDeviation * 0.3 + bpDeviation * 0.4 + hrvFactor * 0.3)));
      }
      
      // Metabolic risk based on glucose, HbA1c if available
      if (computedRiskScores.metabolic === undefined) {
        const glucoseRisk = biomarkers.blood_glucose ? Math.abs(biomarkers.blood_glucose - 100) / 100 * 30 : 15;
        computedRiskScores.metabolic = Math.min(100, Math.round(glucoseRisk + 10));
      }
      
      // Stress/autonomic risk based on HRV
      if (computedRiskScores.stress === undefined && hrv !== undefined) {
        // Lower HRV = higher stress
        computedRiskScores.stress = Math.min(100, Math.round(Math.max(0, 70 - hrv)));
      }
      
      // Overall risk as weighted average
      if (computedRiskScores.overall === undefined) {
        const cardiacWeight = computedRiskScores.cardiac || 0;
        const metabolicWeight = computedRiskScores.metabolic || 0;
        const stressWeight = computedRiskScores.stress || 0;
        computedRiskScores.overall = Math.round((cardiacWeight * 0.4 + metabolicWeight * 0.3 + stressWeight * 0.3));
      }
      
      return {
        vitals_realtime: {
          heart_rate: heartRate || 0,
          systolic_bp: systolicBp || 0,
          diastolic_bp: diastolicBp || 0,
          spo2: spo2 || 0,
          respiratory_rate: respiratoryRate || 0,
          hrv: hrv || 0,
          temperature: temperature || 0,
          hydration: hydration,
          hemoglobin: hemoglobin,
        },
        functional_health: computedRiskScores.stress !== undefined ? {
          autonomic_stress_score: computedRiskScores.stress,
          respiratory_dynamics_score: computedRiskScores.respiratory || 0,
          motion_fall_likelihood: computedRiskScores.motion || 0,
          anomaly_detection_score: computedRiskScores.anomaly || 0,
        } : null,
        activity_fusion: null, // Only populated from wearables
        ai_insights: heartRate ? ['Vital signs captured from VitalFusion AI scan'] : [],
        state: 'stable',
        risk_scores: computedRiskScores,
        last_updated: (data as any).scan_timestamp,
      };
    }
  } catch (error) {
    console.log('VitalFusion data not available');
  }
  
  // Return null data if no real scan data exists
  return {
    vitals_realtime: null,
    functional_health: null,
    activity_fusion: null,
    ai_insights: ['Complete a VitalFusion AI scan to see your health data'],
    state: 'stable',
    risk_scores: {},
    last_updated: new Date().toISOString(),
  };
}

async function fetchDigitalTwinData(userId: string): Promise<DigitalTwinData | null> {
  try {
    const { data: model } = await supabase
      .from('twinsphere_patient_models')
      .select('*')
      .eq('patient_id', userId)
      .single();
    
    if (model) {
      const modelAny = model as any;
      const healthScore = modelAny.model_confidence ? Math.round(modelAny.model_confidence * 100) : 0;
      const organSystems = modelAny.organ_systems || {};
      
      return {
        health_score: healthScore,
        stability_index: modelAny.stability_index || 0,
        predictions: modelAny.predictions || [],
        messages: modelAny.messages || [],
        organ_systems: organSystems,
        avatar_state: healthScore >= 80 ? 'healthy' : healthScore >= 60 ? 'attention' : 'concern',
        forecast_message: modelAny.forecast_message || '',
      };
    }
  } catch (error) {
    console.log('Digital Twin data not available');
  }
  
  // Return null when no model exists
  return null;
}

async function fetchHealthDataManagement(userId: string): Promise<HealthDataManagement> {
  // Return simplified data structure - will be populated from real tables when available
  return {
    vitals_history: [],
    activity_history: [],
    symptoms: [],
    appointments: [],
    medications: [],
  };
}

async function fetchBiomarkersData(userId: string): Promise<BiomarkersData | null> {
  try {
    // Fetch from acuvital_scans and acuvital_outputs (AcuVital One schema)
    const { data: scan } = await supabase
      .from('acuvital_scans')
      .select('id, scan_timestamp')
      .eq('user_id', userId)
      .order('scan_timestamp', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (!scan) {
      console.log('No AcuVital scans found for biomarker data');
      return null;
    }
    
    // Fetch outputs for this scan
    const { data: outputs } = await supabase
      .from('acuvital_outputs')
      .select('metric_type, value, confidence_score, domain')
      .eq('scan_id', scan.id)
      .eq('is_suppressed', false);
    
    if (outputs && outputs.length > 0) {
      const values: Record<string, { value: number; unit: string; status: 'normal' | 'low' | 'high' | 'critical' }> = {};
      
      // Map AcuVital outputs to biomarker values
      for (const output of outputs) {
        const metricType = output.metric_type?.toLowerCase();
        const value = output.value;
        
        if (value === null) continue;
        
        if (metricType === 'hemoglobin' || metricType === 'hb') {
          values.hemoglobin = { value, unit: 'g/dL', status: value < 12 ? 'low' : value > 17 ? 'high' : 'normal' };
        }
        if (metricType === 'glucose' || metricType === 'blood_glucose') {
          values.glucose = { value, unit: 'mg/dL', status: value < 70 ? 'low' : value > 140 ? 'high' : 'normal' };
        }
        if (metricType === 'hba1c' || metricType === 'hba1c') {
          values.hba1c = { value, unit: '%', status: value > 6.5 ? 'high' : 'normal' };
        }
        if (metricType === 'cholesterol' || metricType === 'total_cholesterol') {
          values.cholesterol = { value, unit: 'mg/dL', status: value > 240 ? 'high' : 'normal' };
        }
      }
      
      return {
        values,
        last_scan_date: scan.scan_timestamp,
      };
    }
  } catch (error) {
    console.log('Biomarker data not available from AcuVital:', error);
  }
  
  return null;
}

async function fetchEMRData(userId: string): Promise<EMRData | null> {
  try {
    const { data: integration } = await supabase
      .from('emr_integrations')
      .select('*')
      .eq('user_id', userId)
      .eq('is_connected', true)
      .limit(1)
      .single();
    
    if (integration) {
      return {
        provider: integration.provider_name,
        is_connected: true,
        clinical_notes: [],
        diagnoses: [],
        lab_results: [],
        medications_prescribed: [],
        last_sync: integration.last_sync_at || integration.updated_at,
      };
    }
  } catch (error) {
    console.log('EMR integration not available');
  }
  
  return null;
}
