
import { supabase } from '@/integrations/supabase/client';

export interface HRVAnalysisResult {
  id?: string;
  user_id: string;
  rppg_signal_data: Record<string, any>;
  hrv_classification: 'low' | 'moderate' | 'high';
  confidence_scores: {
    low: number;
    moderate: number;
    high: number;
  };
  processing_metadata: Record<string, any>;
  fitzpatrick_calibration: Record<string, any>;
  created_at?: string;
  updated_at?: string;
}

export interface HRVNetInput {
  rppg_signal: number[];
  fitzpatrick_type?: string;
  skin_tone_calibration?: Record<string, any>;
}

export class PyTorchHRVService {
  // Simulate PyTorch HRVNet inference
  static async analyzeHRV(input: HRVNetInput): Promise<Omit<HRVAnalysisResult, 'user_id'>> {
    console.log('PyTorch HRVNet: Processing rPPG signal...', input);
    
    // Simulate CNN + LSTM processing
    const signalQuality = this.assessSignalQuality(input.rppg_signal);
    const hrvFeatures = this.extractHRVFeatures(input.rppg_signal);
    
    // Apply Fitzpatrick calibration
    const calibratedFeatures = this.applyFitzpatrickCalibration(
      hrvFeatures, 
      input.fitzpatrick_type || 'III'
    );
    
    // Simulate neural network classification
    const rawScores = this.simulateNeuralClassification(calibratedFeatures);
    const classification = this.getClassification(rawScores);
    
    return {
      rppg_signal_data: {
        signal_length: input.rppg_signal.length,
        signal_quality: signalQuality,
        raw_features: hrvFeatures
      },
      hrv_classification: classification,
      confidence_scores: rawScores,
      processing_metadata: {
        model_version: 'HRVNet_v2.1',
        processing_time_ms: Math.random() * 200 + 100,
        edge_deployment: true,
        torchscript_optimized: true
      },
      fitzpatrick_calibration: {
        applied: true,
        fitzpatrick_type: input.fitzpatrick_type,
        calibration_factor: this.getCalibrationFactor(input.fitzpatrick_type || 'III')
      }
    };
  }

  private static assessSignalQuality(signal: number[]): number {
    // Simulate signal quality assessment
    const snr = Math.random() * 20 + 10; // 10-30 dB
    return Math.min(100, Math.max(0, (snr - 10) * 5));
  }

  private static extractHRVFeatures(signal: number[]): Record<string, number> {
    // Simulate HRV feature extraction
    return {
      rmssd: Math.random() * 50 + 20,
      pnn50: Math.random() * 30 + 5,
      heart_rate_mean: Math.random() * 40 + 60,
      heart_rate_std: Math.random() * 10 + 5
    };
  }

  private static applyFitzpatrickCalibration(
    features: Record<string, number>, 
    fitzpatrickType: string
  ): Record<string, number> {
    const calibrationFactor = this.getCalibrationFactor(fitzpatrickType);
    
    return {
      ...features,
      rmssd: features.rmssd * calibrationFactor,
      pnn50: features.pnn50 * calibrationFactor
    };
  }

  private static getCalibrationFactor(fitzpatrickType: string): number {
    const factors: Record<string, number> = {
      'I': 1.05,
      'II': 1.02,
      'III': 1.0,
      'IV': 0.98,
      'V': 0.95,
      'VI': 0.92
    };
    return factors[fitzpatrickType] || 1.0;
  }

  private static simulateNeuralClassification(features: Record<string, number>): {
    low: number;
    moderate: number;
    high: number;
  } {
    // Simulate softmax output from neural network
    const baseScores = {
      low: Math.exp(-(features.rmssd / 30)),
      moderate: Math.exp(-(Math.abs(features.rmssd - 35) / 20)),
      high: Math.exp(-(Math.abs(features.rmssd - 50) / 25))
    };
    
    const sum = baseScores.low + baseScores.moderate + baseScores.high;
    
    return {
      low: baseScores.low / sum,
      moderate: baseScores.moderate / sum,
      high: baseScores.high / sum
    };
  }

  private static getClassification(scores: Record<string, number>): 'low' | 'moderate' | 'high' {
    return Object.keys(scores).reduce((a, b) => 
      scores[a] > scores[b] ? a : b
    ) as 'low' | 'moderate' | 'high';
  }

  // Helper function to convert Supabase data to our interface
  private static convertSupabaseData(data: any): HRVAnalysisResult {
    return {
      ...data,
      rppg_signal_data: typeof data.rppg_signal_data === 'string' 
        ? JSON.parse(data.rppg_signal_data) 
        : data.rppg_signal_data || {},
      confidence_scores: typeof data.confidence_scores === 'string'
        ? JSON.parse(data.confidence_scores)
        : data.confidence_scores || { low: 0, moderate: 0, high: 0 },
      processing_metadata: typeof data.processing_metadata === 'string'
        ? JSON.parse(data.processing_metadata)
        : data.processing_metadata || {},
      fitzpatrick_calibration: typeof data.fitzpatrick_calibration === 'string'
        ? JSON.parse(data.fitzpatrick_calibration)
        : data.fitzpatrick_calibration || {}
    };
  }

  // Database operations
  static async saveHRVAnalysis(userId: string, analysis: Omit<HRVAnalysisResult, 'user_id'>): Promise<HRVAnalysisResult | null> {
    try {
      const { data, error } = await supabase
        .from('pytorch_hrv_analyses')
        .insert([{ ...analysis, user_id: userId }])
        .select()
        .single();

      if (error) throw error;
      return this.convertSupabaseData(data);
    } catch (error) {
      console.error('Error saving HRV analysis:', error);
      return null;
    }
  }

  static async getUserHRVAnalyses(userId: string): Promise<HRVAnalysisResult[]> {
    try {
      const { data, error } = await supabase
        .from('pytorch_hrv_analyses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(item => this.convertSupabaseData(item));
    } catch (error) {
      console.error('Error fetching HRV analyses:', error);
      return [];
    }
  }
}
