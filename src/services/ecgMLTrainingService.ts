

import { supabase } from '@/integrations/supabase/client';

export interface ECGMLModule {
  id?: string;
  user_id: string;
  module_name: string;
  module_type: string;
  prompt: string;
  modifiers: string[];
  output_type: string;
  tags: string[];
  configuration: Record<string, any>;
  status: 'inactive' | 'active' | 'generating' | 'completed';
  enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ECGSyntheticData {
  id?: string;
  user_id: string;
  module_id: string;
  generation_session_id: string;
  data_type: string;
  synthetic_data: Record<string, any>;
  morphology_profile: string;
  lead_configuration: string;
  quality_metrics: Record<string, any>;
  fairness_metadata: Record<string, any>;
  generation_metadata: Record<string, any>;
  created_at?: string;
  updated_at?: string;
}

// Helper functions to safely convert Json to expected types
const safeJsonToRecord = (json: any): Record<string, any> => {
  if (json === null || json === undefined) return {};
  if (typeof json === 'object' && !Array.isArray(json)) return json as Record<string, any>;
  if (typeof json === 'string') {
    try {
      return JSON.parse(json);
    } catch {
      return {};
    }
  }
  return {};
};

const safeJsonToStringArray = (json: any): string[] => {
  if (Array.isArray(json)) return json;
  if (typeof json === 'string') {
    try {
      const parsed = JSON.parse(json);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const safeStatusConversion = (status: string): 'inactive' | 'active' | 'generating' | 'completed' => {
  if (['inactive', 'active', 'generating', 'completed'].includes(status)) {
    return status as 'inactive' | 'active' | 'generating' | 'completed';
  }
  return 'inactive'; // Default fallback
};

export class ECGMLTrainingService {
  static async getModules(userId: string): Promise<ECGMLModule[]> {
    try {
      const { data, error } = await supabase
        .from('ecg_ml_training_modules')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error:', error);
        throw new Error(`Failed to fetch modules: ${error.message}`);
      }

      return (data || []).map(module => ({
        ...module,
        modifiers: safeJsonToStringArray(module.modifiers),
        tags: safeJsonToStringArray(module.tags),
        configuration: safeJsonToRecord(module.configuration),
        status: safeStatusConversion(module.status)
      }));
    } catch (error) {
      console.error('Error in getModules:', error);
      throw error;
    }
  }

  static async createModule(module: Omit<ECGMLModule, 'id'>): Promise<ECGMLModule> {
    try {
      const { data, error } = await supabase
        .from('ecg_ml_training_modules')
        .insert({
          ...module,
          modifiers: JSON.stringify(module.modifiers),
          tags: JSON.stringify(module.tags),
          configuration: JSON.stringify(module.configuration)
        })
        .select()
        .single();

      if (error) {
        console.error('Supabase error:', error);
        throw new Error(`Failed to create module: ${error.message}`);
      }

      return {
        ...data,
        modifiers: safeJsonToStringArray(data.modifiers),
        tags: safeJsonToStringArray(data.tags),
        configuration: safeJsonToRecord(data.configuration),
        status: safeStatusConversion(data.status)
      };
    } catch (error) {
      console.error('Error in createModule:', error);
      throw error;
    }
  }

  static async updateModuleStatus(moduleId: string, status: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('ecg_ml_training_modules')
        .update({ status })
        .eq('id', moduleId);

      if (error) {
        console.error('Supabase error:', error);
        throw new Error(`Failed to update module status: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in updateModuleStatus:', error);
      throw error;
    }
  }

  static async getSyntheticData(userId: string, moduleId?: string): Promise<ECGSyntheticData[]> {
    try {
      let query = supabase
        .from('ecg_synthetic_training_data')
        .select('*')
        .eq('user_id', userId);

      if (moduleId) {
        query = query.eq('module_id', moduleId);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error:', error);
        throw new Error(`Failed to fetch synthetic data: ${error.message}`);
      }

      return (data || []).map(item => ({
        ...item,
        synthetic_data: safeJsonToRecord(item.synthetic_data),
        quality_metrics: safeJsonToRecord(item.quality_metrics),
        fairness_metadata: safeJsonToRecord(item.fairness_metadata),
        generation_metadata: safeJsonToRecord(item.generation_metadata)
      }));
    } catch (error) {
      console.error('Error in getSyntheticData:', error);
      throw error;
    }
  }

  static async createSyntheticData(data: Omit<ECGSyntheticData, 'id'>): Promise<ECGSyntheticData> {
    try {
      const { data: result, error } = await supabase
        .from('ecg_synthetic_training_data')
        .insert({
          ...data,
          synthetic_data: JSON.stringify(data.synthetic_data),
          quality_metrics: JSON.stringify(data.quality_metrics),
          fairness_metadata: JSON.stringify(data.fairness_metadata),
          generation_metadata: JSON.stringify(data.generation_metadata)
        })
        .select()
        .single();

      if (error) {
        console.error('Supabase error:', error);
        throw new Error(`Failed to create synthetic data: ${error.message}`);
      }

      return {
        ...result,
        synthetic_data: safeJsonToRecord(result.synthetic_data),
        quality_metrics: safeJsonToRecord(result.quality_metrics),
        fairness_metadata: safeJsonToRecord(result.fairness_metadata),
        generation_metadata: safeJsonToRecord(result.generation_metadata)
      };
    } catch (error) {
      console.error('Error in createSyntheticData:', error);
      throw error;
    }
  }

  static async getTrainingStats(userId: string): Promise<{
    totalModules: number;
    activeModules: number;
    completedModules: number;
    totalSyntheticSamples: number;
    dataByType: Record<string, number>;
    fairnessDistribution: Record<string, number>;
  }> {
    try {
      // Get module stats
      const { data: modules, error: modulesError } = await supabase
        .from('ecg_ml_training_modules')
        .select('status')
        .eq('user_id', userId);

      if (modulesError) {
        console.error('Supabase error:', modulesError);
        throw new Error(`Failed to fetch module stats: ${modulesError.message}`);
      }

      // Get synthetic data stats
      const { data: syntheticData, error: dataError } = await supabase
        .from('ecg_synthetic_training_data')
        .select('data_type, fairness_metadata')
        .eq('user_id', userId);

      if (dataError) {
        console.error('Supabase error:', dataError);
        throw new Error(`Failed to fetch synthetic data stats: ${dataError.message}`);
      }

      const moduleStats = modules?.reduce((acc, module) => {
        acc.totalModules++;
        if (module.status === 'active' || module.status === 'generating') {
          acc.activeModules++;
        }
        if (module.status === 'completed') {
          acc.completedModules++;
        }
        return acc;
      }, { totalModules: 0, activeModules: 0, completedModules: 0 }) || {
        totalModules: 0,
        activeModules: 0,
        completedModules: 0
      };

      const dataByType = syntheticData?.reduce((acc, data) => {
        acc[data.data_type] = (acc[data.data_type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const fairnessDistribution = syntheticData?.reduce((acc, data) => {
        const fairnessMetadata = safeJsonToRecord(data.fairness_metadata);
        const ethnicity = fairnessMetadata.ethnicity || 'unknown';
        acc[ethnicity] = (acc[ethnicity] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      return {
        ...moduleStats,
        totalSyntheticSamples: syntheticData?.length || 0,
        dataByType,
        fairnessDistribution
      };
    } catch (error) {
      console.error('Error in getTrainingStats:', error);
      throw error;
    }
  }
}

