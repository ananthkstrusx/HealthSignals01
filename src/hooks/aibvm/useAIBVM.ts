import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface AIBVMParticipant {
  id: string;
  study_id: string;
  name: string;
  date_of_birth: string;
  gender: string;
  weight?: number;
  height?: number;
  bmi?: number;
  ethnicity?: string;
  medical_history?: any;
  medications?: any[];
  region?: string;
  country?: string;
  lab_partner_name?: string;
  lab_partner_id?: string;
  provider_organization?: string;
  regulatory_approval_info?: any;
  qr_barcode?: string;
  created_at: string;
  updated_at: string;
}

export interface AIBVMMeasurement {
  id: string;
  study_id: string;
  biomarker_type: string;
  ai_predicted_value?: number;
  measurement_timestamp: string;
  quality_flag: 'good' | 'fair' | 'poor' | 'failed';
  measurement_attempts: number;
  device_id?: string;
  ai_model_version?: string;
  sensor_data?: any;
  environmental_data?: any;
  qc_checks?: any;
  retry_reasons?: string[];
}

export interface AIBVMLabData {
  id: string;
  study_id: string;
  lab_sample_id?: string;
  lab_timestamp?: string;
  biomarker_type: string;
  lab_reference_value?: number;
  lab_method?: string;
  lab_facility?: string;
  lab_technician?: string;
  quality_control_passed: boolean;
}

export interface AIBVMValidationMetric {
  id: string;
  study_id: string;
  biomarker_type: string;
  measurement_id?: string;
  lab_data_id?: string;
  absolute_error?: number;
  relative_error?: number;
  bias?: number;
  is_outlier: boolean;
  outlier_reason?: string;
  model_drift_flag: boolean;
  calculated_at: string;
}

export interface AIBVMNotification {
  id: string;
  notification_type: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  study_id?: string;
  related_measurement_id?: string;
  is_read: boolean;
  sent_to: string[];
  created_at: string;
  resolved_at?: string;
  resolved_by?: string;
}

export interface AIBVMComprehensiveBiomarker {
  id: string;
  study_id: string;
  created_by?: string;
  organization_id?: string;
  measurement_timestamp: string;
  biomarker_type: string;
  
  // Vital Signs
  heart_rate?: number;
  respiration_rate?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  spo2?: number;
  temperature?: number;
  
  // Blood Biomarkers
  hemoglobin?: number;
  hematocrit?: number;
  hba1c?: number;
  blood_glucose?: number;
  total_cholesterol?: number;
  hdl_cholesterol?: number;
  ldl_cholesterol?: number;
  triglycerides?: number;
  bilirubin?: number;
  albumin?: number;
  creatinine?: number;
  blood_urea_nitrogen?: number;
  
  // Additional Biomarkers
  melanin_index?: number;
  stpi_score?: number;
  custom_biomarker_index?: number;
  
  // Metadata
  measurement_method?: string;
  device_id?: string;
  lab_facility?: string;
  lab_technician?: string;
  quality_control_passed: boolean;
  confidence_score: number;
  
  // Lab Reference Data
  lab_sample_id?: string;
  lab_timestamp?: string;
  lab_reference_values: any;
  lab_methods: any;
  
  // Processing Metadata
  processing_metadata: any;
  notes?: string;
  
  created_at: string;
  updated_at: string;
}

export const useAIBVM = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Participant Operations
  const createParticipant = useCallback(async (participantData: Omit<AIBVMParticipant, 'id' | 'study_id' | 'created_at' | 'updated_at'>) => {
    setIsLoading(true);
    try {
      // Generate study ID
      const studyId = `AIBVM-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const { data, error } = await supabase
        .from('aibvm_participants')
        .insert({
          ...participantData,
          study_id: studyId,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Participant Created",
        description: `Study ID: ${studyId}`,
      });

      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchParticipants = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('aibvm_participants')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  // Measurement Operations
  const createMeasurement = useCallback(async (measurementData: Omit<AIBVMMeasurement, 'id' | 'measurement_timestamp'>) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('aibvm_measurements')
        .insert(measurementData)
        .select()
        .single();

      if (error) throw error;

      // Log audit trail
      await supabase.from('aibvm_audit_logs').insert({
        study_id: measurementData.study_id!,
        measurement_id: data.id,
        action_type: 'measurement_created',
        action_details: measurementData,
        user_id: (await supabase.auth.getUser()).data.user?.id
      });

      toast({
        title: "Measurement Created",
        description: `Biomarker: ${measurementData.biomarker_type}`,
      });

      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchMeasurements = useCallback(async (studyId?: string) => {
    try {
      let query = supabase
        .from('aibvm_measurements')
        .select('*')
        .order('measurement_timestamp', { ascending: false });

      if (studyId) {
        query = query.eq('study_id', studyId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  // Lab Data Operations
  const createLabData = useCallback(async (labData: Omit<AIBVMLabData, 'id'>) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('aibvm_lab_data')
        .insert(labData)
        .select()
        .single();

      if (error) throw error;

      // Log audit trail
      await supabase.from('aibvm_audit_logs').insert({
        study_id: labData.study_id!,
        lab_data_id: data.id,
        action_type: 'lab_data_linked',
        action_details: labData,
        user_id: (await supabase.auth.getUser()).data.user?.id
      });

      toast({
        title: "Lab Data Linked",
        description: `Sample ID: ${labData.lab_sample_id}`,
      });

      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchLabData = useCallback(async (studyId?: string) => {
    try {
      let query = supabase
        .from('aibvm_lab_data')
        .select('*')
        .order('created_at', { ascending: false });

      if (studyId) {
        query = query.eq('study_id', studyId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  // Validation Metrics
  const calculateValidationMetrics = useCallback(async (studyId: string, biomarkerType: string) => {
    try {
      // Fetch measurements and lab data for comparison
      const [measurements, labData] = await Promise.all([
        fetchMeasurements(studyId),
        fetchLabData(studyId)
      ]);

      const biomarkerMeasurements = measurements.filter(m => m.biomarker_type === biomarkerType);
      const biomarkerLabData = labData.filter(l => l.biomarker_type === biomarkerType);

      // Calculate metrics for each pair
      for (const measurement of biomarkerMeasurements) {
        const correspondingLab = biomarkerLabData.find(l => l.study_id === measurement.study_id);
        
        if (correspondingLab && measurement.ai_predicted_value && correspondingLab.lab_reference_value) {
          const absoluteError = Math.abs(measurement.ai_predicted_value - correspondingLab.lab_reference_value);
          const relativeError = (absoluteError / correspondingLab.lab_reference_value) * 100;
          const bias = measurement.ai_predicted_value - correspondingLab.lab_reference_value;
          
          // Simple outlier detection (3 sigma rule)
          const isOutlier = Math.abs(bias) > 3 * Math.sqrt(Math.abs(bias));

          await supabase.from('aibvm_validation_metrics').insert({
            study_id: studyId,
            biomarker_type: biomarkerType,
            measurement_id: measurement.id,
            lab_data_id: correspondingLab.id,
            absolute_error: absoluteError,
            relative_error: relativeError,
            bias: bias,
            is_outlier: isOutlier,
            outlier_reason: isOutlier ? 'Statistical outlier (3-sigma)' : null,
            model_drift_flag: false
          });
        }
      }

      toast({
        title: "Validation Metrics Calculated",
        description: `Processed ${biomarkerMeasurements.length} measurements`,
      });

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  }, [toast, fetchMeasurements, fetchLabData]);

  const fetchValidationMetrics = useCallback(async (studyId?: string) => {
    try {
      let query = supabase
        .from('aibvm_validation_metrics')
        .select('*')
        .order('calculated_at', { ascending: false });

      if (studyId) {
        query = query.eq('study_id', studyId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  // Notifications
  const createNotification = useCallback(async (notificationData: Omit<AIBVMNotification, 'id' | 'created_at' | 'is_read'>) => {
    try {
      const { data, error } = await supabase
        .from('aibvm_notifications')
        .insert(notificationData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      throw error;
    }
  }, [toast]);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('aibvm_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  // Region & Lab Partner Operations
  const fetchRegions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('aibvm_regions')
        .select('*')
        .order('region_name');
      
      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  const fetchLabPartners = useCallback(async (region?: string) => {
    try {
      let query = supabase
        .from('aibvm_lab_partners')
        .select('*')
        .eq('status', 'active');
      
      if (region) {
        query = query.eq('region', region);
      }
      
      const { data, error } = await query.order('name');
      
      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  const createLabPartner = useCallback(async (partnerData: any) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('aibvm_lab_partners')
        .insert([partnerData])
        .select()
        .single();
      
      if (error) throw error;

      toast({
        title: "Lab Partner Created",
        description: `${partnerData.name} added successfully`,
      });

      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  // Audit Log Operations
  const createAuditLog = useCallback(async (auditData: any) => {
    try {
      const { data, error } = await supabase
        .from('aibvm_audit_logs')
        .insert({
          ...auditData,
          user_id: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('Error creating audit log:', error);
      return null;
    }
  }, []);

  const fetchAuditLogs = useCallback(async (studyId?: string) => {
    try {
      let query = supabase
        .from('aibvm_audit_logs')
        .select('*')
        .order('timestamp', { ascending: false });

      if (studyId) {
        query = query.eq('study_id', studyId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  // Sync Status Operations
  const createSyncStatus = useCallback(async (syncData: any) => {
    try {
      const { data, error } = await supabase
        .from('aibvm_sync_status')
        .insert(syncData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('Error creating sync status:', error);
      return null;
    }
  }, []);

  const fetchSyncStatus = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('aibvm_sync_status')
        .select('*')
        .order('last_sync_attempt', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  // Comprehensive Biomarkers Operations
  // SECURITY: Automatic ownership tracking for research data access control
  const createComprehensiveBiomarker = useCallback(async (biomarkerData: Omit<AIBVMComprehensiveBiomarker, 'id' | 'created_at' | 'updated_at'>) => {
    setIsLoading(true);
    try {
      // Get current user and their organization for access control
      const { data: { user } } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user?.id)
        .single();
      
      // Add ownership fields for RLS policy enforcement
      const dataWithOwnership = {
        ...biomarkerData,
        created_by: user?.id,
        organization_id: profile?.organization_id
      };
      
      const { data, error } = await supabase
        .from('aibvm_comprehensive_biomarkers')
        .insert(dataWithOwnership)
        .select()
        .single();

      if (error) throw error;

      // Log audit trail
      await supabase.from('aibvm_audit_logs').insert({
        study_id: biomarkerData.study_id,
        action_type: 'comprehensive_biomarker_created',
        action_details: dataWithOwnership,
        user_id: user?.id
      });

      toast({
        title: "Comprehensive Biomarker Data Created",
        description: `Study ID: ${biomarkerData.study_id}`,
      });

      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const fetchComprehensiveBiomarkers = useCallback(async (studyId?: string) => {
    try {
      let query = supabase
        .from('aibvm_comprehensive_biomarkers')
        .select('*')
        .order('measurement_timestamp', { ascending: false });

      if (studyId) {
        query = query.eq('study_id', studyId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      return [];
    }
  }, [toast]);

  const updateComprehensiveBiomarker = useCallback(async (id: string, updates: Partial<AIBVMComprehensiveBiomarker>) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('aibvm_comprehensive_biomarkers')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Biomarker Data Updated",
        description: `Record ${id} updated successfully`,
      });

      return data;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  // Create biomarker validation entry (for BiomarkerValidationNode)
  const createBiomarkerValidationEntry = useCallback(async (entryData: {
    biomarker_type: string;
    forecura_value: number;
    reference_value: number;
    deviation: number;
    accuracy_score: number;
    study_id?: string;
  }) => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const studyId = entryData.study_id || `VALIDATION-${Date.now()}`;
      
      const { data, error } = await supabase
        .from('aibvm_validation_metrics')
        .insert({
          study_id: studyId,
          biomarker_type: entryData.biomarker_type,
          absolute_error: Math.abs(entryData.deviation),
          relative_error: (Math.abs(entryData.deviation) / entryData.reference_value) * 100,
          bias: entryData.deviation,
          is_outlier: entryData.accuracy_score < 70,
          outlier_reason: entryData.accuracy_score < 70 ? 'Low accuracy score' : null,
          model_drift_flag: false
        })
        .select()
        .single();

      if (error) throw error;

      // Log audit trail
      await supabase.from('aibvm_audit_logs').insert({
        study_id: studyId,
        action_type: 'biomarker_validation_entry_created',
        action_details: {
          ...entryData,
          forecura_value: entryData.forecura_value,
          reference_value: entryData.reference_value
        },
        user_id: user?.id
      });

      return data;
    } catch (error: any) {
      console.error('Error creating biomarker validation entry:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch biomarker validation entries
  const fetchBiomarkerValidationEntries = useCallback(async (biomarkerType?: string) => {
    try {
      let query = supabase
        .from('aibvm_validation_metrics')
        .select('*')
        .order('calculated_at', { ascending: false })
        .limit(50);

      if (biomarkerType) {
        query = query.eq('biomarker_type', biomarkerType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('Error fetching biomarker validation entries:', error);
      return [];
    }
  }, []);

  // Create BP validation entry (for BloodPressureValidationNode)
  const createBPValidationEntry = useCallback(async (entryData: {
    forecura_systolic: number;
    forecura_diastolic: number;
    reference_systolic: number;
    reference_diastolic: number;
    heart_rate: number;
    deviation_systolic: number;
    deviation_diastolic: number;
    accuracy_score: number;
    study_id?: string;
  }) => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const studyId = entryData.study_id || `BP-VALIDATION-${Date.now()}`;
      
      // Store BP validation as a measurement with environmental_data containing BP details
      const { data, error } = await supabase
        .from('aibvm_measurements')
        .insert({
          study_id: studyId,
          biomarker_type: 'blood_pressure',
          ai_predicted_value: entryData.forecura_systolic,
          quality_flag: entryData.accuracy_score >= 85 ? 'good' : entryData.accuracy_score >= 70 ? 'fair' : 'poor',
          measurement_attempts: 1,
          environmental_data: {
            forecura_systolic: entryData.forecura_systolic,
            forecura_diastolic: entryData.forecura_diastolic,
            reference_systolic: entryData.reference_systolic,
            reference_diastolic: entryData.reference_diastolic,
            heart_rate: entryData.heart_rate,
            deviation_systolic: entryData.deviation_systolic,
            deviation_diastolic: entryData.deviation_diastolic,
            accuracy_score: entryData.accuracy_score
          }
        })
        .select()
        .single();

      if (error) throw error;

      // Also create validation metric entry
      await supabase.from('aibvm_validation_metrics').insert({
        study_id: studyId,
        biomarker_type: 'blood_pressure',
        measurement_id: data.id,
        absolute_error: Math.max(Math.abs(entryData.deviation_systolic), Math.abs(entryData.deviation_diastolic)),
        relative_error: (Math.abs(entryData.deviation_systolic) / entryData.reference_systolic) * 100,
        bias: entryData.deviation_systolic,
        is_outlier: entryData.accuracy_score < 70,
        outlier_reason: entryData.accuracy_score < 70 ? 'Low accuracy score' : null,
        model_drift_flag: false
      });

      // Log audit trail
      await supabase.from('aibvm_audit_logs').insert({
        study_id: studyId,
        action_type: 'bp_validation_entry_created',
        action_details: entryData,
        user_id: user?.id
      });

      return data;
    } catch (error: any) {
      console.error('Error creating BP validation entry:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch BP validation entries
  const fetchBPValidationEntries = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('aibvm_measurements')
        .select('*')
        .eq('biomarker_type', 'blood_pressure')
        .order('measurement_timestamp', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('Error fetching BP validation entries:', error);
      return [];
    }
  }, []);

  return {
    isLoading,
    createParticipant,
    fetchParticipants,
    createMeasurement,
    fetchMeasurements,
    createLabData,
    fetchLabData,
    createComprehensiveBiomarker,
    fetchComprehensiveBiomarkers,
    updateComprehensiveBiomarker,
    calculateValidationMetrics,
    fetchValidationMetrics,
    createNotification,
    fetchNotifications,
    fetchRegions,
    fetchLabPartners,
    createLabPartner,
    createAuditLog,
    fetchAuditLogs,
    createSyncStatus,
    fetchSyncStatus,
    // New validation entry functions
    createBiomarkerValidationEntry,
    fetchBiomarkerValidationEntries,
    createBPValidationEntry,
    fetchBPValidationEntries,
  };
};