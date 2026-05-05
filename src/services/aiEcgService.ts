
import { supabase } from '@/integrations/supabase/client';
import { isValidUUID } from '@/utils/validation';

export interface EcgAnalysis {
  id?: string;
  user_id: string;
  ecg_data: Record<string, any>;
  ecg_type: '1-lead' | '12-lead';
  ai_model: string;
  heart_rate?: number;
  rhythm_classification?: string;
  anomalies?: Record<string, any>;
  confidence_score?: number;
  qrs_duration?: number;
  qt_interval?: number;
  pr_interval?: number;
  detailed_analysis?: string;
  recommendations?: string[];
  image_url?: string;
  pytorch_enhanced?: boolean;
  advanced_cardiac_metrics?: Record<string, any>;
  neural_correlates?: Record<string, any>;
  feature_importance?: Record<string, any>;
  signal_processing_results?: Record<string, any>;
  ml_model_version?: string;
  created_at?: string;
  updated_at?: string;
}

export async function getUserEcgAnalyses(userId: string): Promise<EcgAnalysis[]> {
  if (!isValidUUID(userId)) {
    console.error('Invalid user ID provided to getUserEcgAnalyses');
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('ai_ecg_analyses')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching ECG analyses:', error);
      throw new Error(`Database error: ${error.message}`);
    }

    return (data || []) as EcgAnalysis[];
  } catch (error) {
    console.error('Error in getUserEcgAnalyses:', error);
    return [];
  }
}

export async function analyzeEcg(
  userId: string,
  ecgData: Record<string, any>,
  ecgType: EcgAnalysis['ecg_type'],
  aiModel: string = 'PyTorch-ECG-v4.1'
): Promise<EcgAnalysis | null> {
  if (!isValidUUID(userId)) {
    console.error('Invalid user ID provided to analyzeEcg');
    return null;
  }

  try {
    // Determine which endpoint to use based on data type and model
    const endpoint = aiModel.includes('PyTorch') ? 'pytorch-ecg-ml' : 'ecg-ai-analysis';
    
    console.log(`Calling ${endpoint} for ECG analysis`);
    
    const { data: analysisResult, error: analysisError } = await supabase.functions.invoke(endpoint, {
      body: {
        ecgData,
        ecgType,
        aiModel,
        userId
      }
    });

    if (analysisError) {
      console.error('Analysis function error:', analysisError);
      throw new Error(`Analysis failed: ${analysisError.message}`);
    }

    if (!analysisResult) {
      throw new Error('No analysis result received');
    }

    // Prepare data for database storage
    const analysisForDb: Omit<EcgAnalysis, 'id' | 'created_at' | 'updated_at'> = {
      user_id: userId,
      ecg_data: ecgData,
      ecg_type: ecgType,
      ai_model: aiModel,
      heart_rate: analysisResult.heart_rate,
      rhythm_classification: analysisResult.rhythm_classification,
      anomalies: analysisResult.anomalies || {},
      confidence_score: analysisResult.confidence_score,
      qrs_duration: analysisResult.qrs_duration,
      qt_interval: analysisResult.qt_interval,
      pr_interval: analysisResult.pr_interval,
      detailed_analysis: analysisResult.detailed_analysis,
      recommendations: analysisResult.recommendations || [],
      image_url: ecgData.imageData ? 'data:image/*;base64,stored' : undefined,
      pytorch_enhanced: aiModel.includes('PyTorch'),
      advanced_cardiac_metrics: analysisResult.advanced_cardiac_metrics || {},
      neural_correlates: analysisResult.neural_correlates || {},
      feature_importance: analysisResult.feature_importance || {},
      signal_processing_results: analysisResult.signal_processing_results || {},
      ml_model_version: analysisResult.pytorch_model_info?.model_version || aiModel
    };

    // Store in database
    const { data: dbResult, error: dbError } = await supabase
      .from('ai_ecg_analyses')
      .insert(analysisForDb)
      .select()
      .single();

    if (dbError) {
      console.error('Database storage error:', dbError);
      throw new Error(`Failed to store analysis: ${dbError.message}`);
    }

    console.log('ECG analysis completed and stored successfully');
    return dbResult as EcgAnalysis;

  } catch (error) {
    console.error('Error in analyzeEcg:', error);
    throw error;
  }
}

// Helper function to handle image uploads to Supabase Storage
export async function uploadEcgImage(userId: string, imageFile: File): Promise<string | null> {
  try {
    const fileExt = imageFile.name.split('.').pop();
    const fileName = `${userId}/ecg_${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('ecg-images')
      .upload(fileName, imageFile);

    if (uploadError) {
      console.error('Error uploading ECG image:', uploadError);
      return null;
    }

    // SECURITY: Use signed URL with 1 hour expiration for HIPAA/PDPA compliance
    const { data, error: urlError } = await supabase.storage
      .from('ecg-images')
      .createSignedUrl(fileName, 3600); // 1 hour expiration

    if (urlError || !data?.signedUrl) {
      console.error('Error creating signed URL:', urlError);
      return null;
    }

    return data.signedUrl;
  } catch (error) {
    console.error('Error in uploadEcgImage:', error);
    return null;
  }
}
