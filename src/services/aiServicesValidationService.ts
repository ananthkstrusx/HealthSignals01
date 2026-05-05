import { supabase } from "@/integrations/supabase/client";

export interface AIServiceValidationSummary {
  id: string;
  ai_service: string;
  parameter_name: string;
  total_validations: number;
  confirmed_count: number;
  rejected_count: number;
  flagged_count: number;
  mean_bias?: number;
  std_deviation?: number;
  mean_absolute_error?: number;
  correlation_coefficient?: number;
  bland_altman_upper?: number;
  bland_altman_lower?: number;
  within_threshold_percentage?: number;
  last_validation_at?: string;
  updated_at: string;
}

export interface AIServiceInfo {
  id: string;
  name: string;
  description: string;
  parameters: string[];
  icon: string;
}

export const AI_SERVICES: AIServiceInfo[] = [
  {
    id: 'ai_biomarkers',
    name: 'AI Biomarkers',
    description: 'Blood and metabolic biomarker analysis from facial video',
    parameters: ['hemoglobin', 'spo2', 'glucose', 'blood_pressure_systolic', 'blood_pressure_diastolic', 'heart_rate', 'hrv', 'hba1c', 'cholesterol'],
    icon: 'Droplet',
  },
  {
    id: 'ai_ecg',
    name: 'AI ECG',
    description: 'Electrocardiogram analysis and arrhythmia detection',
    parameters: ['heart_rate', 'qt_interval', 'pr_interval', 'qrs_duration', 'rhythm_classification'],
    icon: 'Activity',
  },
  {
    id: 'ai_dermatology',
    name: 'AI Dermatology',
    description: 'Skin condition analysis and classification',
    parameters: ['skin_condition', 'severity_score', 'malignancy_risk'],
    icon: 'Scan',
  },
  {
    id: 'ai_cognitive',
    name: 'AI Cognitive',
    description: 'Cognitive assessment and neuropsychological analysis',
    parameters: ['mmse_score', 'attention_score', 'memory_score', 'executive_function', 'cas_plus_plus'],
    icon: 'Brain',
  },
  {
    id: 'ai_vitals',
    name: 'AI Vitals',
    description: 'Real-time vital signs monitoring',
    parameters: ['respiratory_rate', 'temperature', 'pulse_rate'],
    icon: 'Heart',
  },
  {
    id: 'vitalfusion',
    name: 'VitalFusion',
    description: 'Multi-modal health signal fusion',
    parameters: ['health_score', 'stress_index', 'recovery_index'],
    icon: 'Layers',
  },
];

// Fetch all AI service validation summaries
export async function fetchAIServicesSummary(): Promise<AIServiceValidationSummary[]> {
  const { data, error } = await supabase
    .from('monitoring_ai_service_validations')
    .select('*')
    .order('ai_service')
    .order('parameter_name');

  if (error) throw error;
  return (data || []) as AIServiceValidationSummary[];
}

// Fetch validation metrics for a specific service
export async function fetchServiceValidationMetrics(serviceName: string): Promise<AIServiceValidationSummary[]> {
  const { data, error } = await supabase
    .from('monitoring_ai_service_validations')
    .select('*')
    .eq('ai_service', serviceName)
    .order('parameter_name');

  if (error) throw error;
  return (data || []) as AIServiceValidationSummary[];
}

// Fetch detailed validation records for a specific service/parameter
export async function fetchParameterValidationDetails(
  service: string,
  parameter: string,
  limit: number = 100
): Promise<any[]> {
  const { data, error } = await supabase
    .from('monitoring_validation_records')
    .select(`
      *,
      monitoring_clinician_events(event_type, actor_role, notes, timestamp)
    `)
    .eq('screening_type', service)
    .eq('biomarker_name', parameter)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

// Trigger ML feedback for a validation
export async function triggerMLFeedback(validationRecordId: string, triggerTraining: boolean = false): Promise<any> {
  const { data, error } = await supabase.functions.invoke('monitoring-ml-feedback', {
    body: {
      validation_record_id: validationRecordId,
      trigger_training: triggerTraining,
    },
  });

  if (error) throw error;
  return data;
}

// Get ML feedback statistics
export async function fetchMLFeedbackStats(aiService?: string, parameterName?: string): Promise<any> {
  const { data, error } = await supabase.functions.invoke('monitoring-ml-feedback', {
    body: {},
    method: 'GET',
  });

  // Direct query for GET requests
  let query = supabase
    .from('monitoring_ai_service_validations')
    .select('*')
    .order('last_validation_at', { ascending: false });

  if (aiService) query = query.eq('ai_service', aiService);
  if (parameterName) query = query.eq('parameter_name', parameterName);

  const { data: stats, error: statsError } = await query;
  if (statsError) throw statsError;

  // Get recent training sessions
  const { data: trainingSessions } = await supabase
    .from('ml_finetuning_sessions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  return { stats, training_sessions: trainingSessions };
}

// Export validation package for regulatory purposes
export async function exportValidationPackage(
  service: string,
  startDate: string,
  endDate: string
): Promise<Blob> {
  // Fetch all validation data for the service within date range
  const { data: validations } = await supabase
    .from('monitoring_validation_records')
    .select(`
      *,
      monitoring_device_observations(
        device_id,
        observation_type,
        metadata,
        monitoring_devices(manufacturer, model, firmware_version, serial_number)
      ),
      monitoring_clinician_events(*)
    `)
    .eq('screening_type', service)
    .gte('created_at', startDate)
    .lte('created_at', endDate);

  // Fetch summary stats
  const { data: summary } = await supabase
    .from('monitoring_ai_service_validations')
    .select('*')
    .eq('ai_service', service);

  // Fetch audit trail
  const { data: auditTrail } = await supabase
    .from('monitoring_audit_trail')
    .select('*')
    .gte('timestamp', startDate)
    .lte('timestamp', endDate)
    .order('timestamp', { ascending: true });

  const exportData = {
    export_date: new Date().toISOString(),
    service,
    date_range: { start: startDate, end: endDate },
    summary: summary || [],
    validations: validations || [],
    audit_trail: auditTrail || [],
    metadata: {
      total_validations: validations?.length || 0,
      export_version: '1.0',
    },
  };

  return new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
}

// Calculate service health status based on validation metrics
export function calculateServiceHealth(summary: AIServiceValidationSummary): {
  status: 'excellent' | 'acceptable' | 'needs_attention' | 'critical';
  score: number;
  reasons: string[];
} {
  const reasons: string[] = [];
  let score = 100;

  // Check within-threshold percentage
  if (summary.within_threshold_percentage !== undefined) {
    if (summary.within_threshold_percentage < 70) {
      score -= 30;
      reasons.push(`Low accuracy: ${summary.within_threshold_percentage.toFixed(1)}% within threshold`);
    } else if (summary.within_threshold_percentage < 85) {
      score -= 15;
      reasons.push(`Moderate accuracy: ${summary.within_threshold_percentage.toFixed(1)}% within threshold`);
    }
  }

  // Check correlation coefficient
  if (summary.correlation_coefficient !== undefined) {
    if (summary.correlation_coefficient < 0.7) {
      score -= 25;
      reasons.push(`Weak correlation: r=${summary.correlation_coefficient.toFixed(3)}`);
    } else if (summary.correlation_coefficient < 0.85) {
      score -= 10;
      reasons.push(`Moderate correlation: r=${summary.correlation_coefficient.toFixed(3)}`);
    }
  }

  // Check mean bias
  if (summary.mean_bias !== undefined && summary.std_deviation !== undefined) {
    const biasRatio = Math.abs(summary.mean_bias) / (summary.std_deviation || 1);
    if (biasRatio > 1) {
      score -= 20;
      reasons.push(`High systematic bias: ${summary.mean_bias.toFixed(2)} ± ${summary.std_deviation.toFixed(2)}`);
    }
  }

  // Check sample size
  if (summary.total_validations < 20) {
    score -= 10;
    reasons.push(`Insufficient data: ${summary.total_validations} validations`);
  }

  // Determine status
  let status: 'excellent' | 'acceptable' | 'needs_attention' | 'critical';
  if (score >= 85) status = 'excellent';
  else if (score >= 70) status = 'acceptable';
  else if (score >= 50) status = 'needs_attention';
  else status = 'critical';

  return { status, score, reasons };
}
