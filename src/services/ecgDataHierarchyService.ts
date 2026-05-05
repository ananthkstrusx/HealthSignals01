import { supabase } from '@/integrations/supabase/client';

export interface ECGDataSource {
  id?: string;
  tier: 'tier_1_real_clinical' | 'tier_2_synthetic_primary' | 'tier_3_real_unpaired' | 'tier_4_synthetic_edge_cases';
  provenance: 'real' | 'synthetic';
  source_name: string;
  source_description?: string;
  target_usage_percentage: number;
  validation_role: 'validation' | 'test' | 'training' | 'fine_tune' | 'pre_training';
  total_samples: number;
  metadata?: any;
}

export interface SyntheticECGConfig {
  id?: string;
  generator_name: string;
  generator_version: string;
  physics_informed: boolean;
  sampling_rate: number;
  duration_seconds: number;
  lead_count: number;
  heart_rate_range: number[];
  rhythm_types: string[];
  pathology_vectors?: any;
  noise_parameters?: any;
  kl_divergence_threshold: number;
  qa_passed: boolean;
}

export interface TrainingStrategy {
  id?: string;
  strategy_name: string;
  stage1_enabled: boolean;
  stage1_synthetic_percentage: number;
  stage1_unlabeled_percentage: number;
  stage2_enabled: boolean;
  stage2_real_weight: number;
  stage2_synthetic_weight: number;
  stage3_enabled: boolean;
  current_stage: number;
  training_progress?: any;
}

export interface DomainGapAudit {
  id?: string;
  fid_score?: number;
  mmd_score?: number;
  kl_divergence?: number;
  qrs_duration_kl?: number;
  qtc_kl?: number;
  st_deviation_kl?: number;
  audit_passed: boolean;
}

export interface ValidationMetrics {
  id?: string;
  accuracy?: number;
  precision_score?: number;
  recall?: number;
  f1_score?: number;
  auc_roc?: number;
  delta_auc_real?: number;
  metric_drift_acceptable: boolean;
  validation_sample_count: number;
}

export const ECGDataHierarchyService = {
  // Data Sources
  async getDataSources() {
    const { data, error } = await supabase
      .from('ecg_data_sources')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  async createDataSource(source: ECGDataSource) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('ecg_data_sources')
      .insert([{ ...source, user_id: user.id }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateDataSource(id: string, updates: Partial<ECGDataSource>) {
    const { data, error } = await supabase
      .from('ecg_data_sources')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Synthetic Configs
  async getSyntheticConfigs() {
    const { data, error } = await supabase
      .from('synthetic_ecg_configs')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  async createSyntheticConfig(config: SyntheticECGConfig) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('synthetic_ecg_configs')
      .insert([{ ...config, user_id: user.id }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Training Strategies
  async getTrainingStrategies() {
    const { data, error } = await supabase
      .from('ecg_training_strategies')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  async createTrainingStrategy(strategy: TrainingStrategy) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('ecg_training_strategies')
      .insert([{ ...strategy, user_id: user.id }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Domain Gap Audits
  async getDomainGapAudits() {
    const { data, error } = await supabase
      .from('ecg_domain_gap_audits')
      .select('*')
      .order('audit_date', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  async createDomainGapAudit(audit: DomainGapAudit) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('ecg_domain_gap_audits')
      .insert([{ ...audit, user_id: user.id }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Validation Metrics
  async getValidationMetrics() {
    const { data, error } = await supabase
      .from('ecg_validation_metrics')
      .select('*')
      .order('validation_date', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  async createValidationMetrics(metrics: ValidationMetrics) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('ecg_validation_metrics')
      .insert([{ ...metrics, user_id: user.id }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Data Provenance
  async getDataProvenance() {
    const { data, error } = await supabase
      .from('ecg_data_provenance')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  }
};
