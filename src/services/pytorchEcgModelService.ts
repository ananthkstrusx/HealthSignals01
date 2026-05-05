
import { supabase } from '@/integrations/supabase/client';

export interface PyTorchEcgModel {
  id?: string;
  model_name: string;
  model_version: string;
  model_type: 'transfer_learning' | 'multimodal_fusion' | 'transformer' | 'bayesian';
  architecture: string;
  training_dataset: string;
  performance_metrics: Record<string, any>;
  model_config: Record<string, any>;
  deployment_ready: boolean;
  created_at?: string;
  updated_at?: string;
}

export async function getPyTorchEcgModels(): Promise<PyTorchEcgModel[]> {
  try {
    const { data, error } = await supabase
      .from('pytorch_ecg_models')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching PyTorch ECG models:', error);
      return [];
    }

    return (data || []) as PyTorchEcgModel[];
  } catch (error) {
    console.error('Error in getPyTorchEcgModels:', error);
    return [];
  }
}

export async function getDeploymentReadyModels(): Promise<PyTorchEcgModel[]> {
  try {
    const { data, error } = await supabase
      .from('pytorch_ecg_models')
      .select('*')
      .eq('deployment_ready', true)
      .order('model_version', { ascending: false });

    if (error) {
      console.error('Error fetching deployment-ready models:', error);
      return [];
    }

    return (data || []) as PyTorchEcgModel[];
  } catch (error) {
    console.error('Error in getDeploymentReadyModels:', error);
    return [];
  }
}

export async function createPyTorchEcgModel(model: Omit<PyTorchEcgModel, 'id' | 'created_at' | 'updated_at'>): Promise<PyTorchEcgModel | null> {
  try {
    const { data, error } = await supabase
      .from('pytorch_ecg_models')
      .insert(model)
      .select()
      .single();

    if (error) {
      console.error('Error creating PyTorch ECG model:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    return data as PyTorchEcgModel;
  } catch (error) {
    console.error('Error in createPyTorchEcgModel:', error);
    return null;
  }
}

export async function updatePyTorchEcgModel(
  id: string, 
  updates: Partial<Omit<PyTorchEcgModel, 'id' | 'created_at' | 'updated_at'>>
): Promise<PyTorchEcgModel | null> {
  try {
    const { data, error } = await supabase
      .from('pytorch_ecg_models')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating PyTorch ECG model:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    return data as PyTorchEcgModel;
  } catch (error) {
    console.error('Error in updatePyTorchEcgModel:', error);
    return null;
  }
}

// Predefined model configurations for different PyTorch architectures
export const MODEL_ARCHITECTURES = {
  'CNN-LSTM': {
    description: 'Convolutional Neural Network with Long Short-Term Memory for temporal pattern recognition',
    use_cases: ['Arrhythmia detection', 'Real-time monitoring'],
    performance_baseline: { accuracy: 0.92, precision: 0.89, recall: 0.91 }
  },
  'Transformer': {
    description: 'Attention-based model for capturing long-range dependencies in ECG signals',
    use_cases: ['Complex rhythm analysis', 'Multi-lead interpretation'],
    performance_baseline: { accuracy: 0.94, precision: 0.92, recall: 0.93 }
  },
  'TSMixer': {
    description: 'Time-Series Mixer for efficient temporal modeling',
    use_cases: ['Real-time analysis', 'Edge deployment'],
    performance_baseline: { accuracy: 0.90, precision: 0.88, recall: 0.89 }
  },
  'Bayesian-CNN': {
    description: 'Bayesian Convolutional Neural Network with uncertainty quantification',
    use_cases: ['Clinical-grade diagnostics', 'Uncertainty-aware predictions'],
    performance_baseline: { accuracy: 0.91, precision: 0.90, recall: 0.88, uncertainty: 0.15 }
  }
};

export const TRAINING_DATASETS = {
  'MIT-BIH': {
    description: 'MIT-BIH Arrhythmia Database - Gold standard for arrhythmia detection',
    samples: 48,
    duration: '30 minutes per record',
    annotations: 'Expert cardiologist verified'
  },
  'PhysioNet': {
    description: 'PhysioNet Challenge datasets for various cardiac conditions',
    samples: 1000,
    duration: 'Variable',
    annotations: 'Multi-center validation'
  },
  'PTB-XL': {
    description: 'Large publicly available electrocardiography dataset',
    samples: 21837,
    duration: '10 seconds per record',
    annotations: 'Comprehensive diagnostic statements'
  }
};
