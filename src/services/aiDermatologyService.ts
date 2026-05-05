
import { supabase } from '@/integrations/supabase/client';

export interface DermatologyAnalysis {
  id: string;
  user_id: string;
  image_url: string;
  body_location: string;
  skin_condition?: string;
  confidence_score?: number;
  ai_model: string;
  ai_diagnoses?: any;
  pytorch_enhanced?: boolean;
  created_at: string;
  updated_at: string;
}

export async function getUserDermatologyAnalyses(userId: string): Promise<DermatologyAnalysis[]> {
  const { data, error } = await supabase
    .from('ai_dermatology_analyses')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching dermatology analyses:', error);
    throw error;
  }

  return data || [];
}

// Check if bucket exists before creating
async function ensureStorageBucket(): Promise<void> {
  const { data: buckets } = await supabase.storage.listBuckets();
  const bucketExists = buckets?.some(b => b.name === 'ai_analysis_images');
  
  if (!bucketExists) {
    const { error } = await supabase.storage.createBucket('ai_analysis_images', {
      public: false,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
      fileSizeLimit: 10 * 1024 * 1024 // 10MB
    });
    
    if (error && !error.message.includes('already exists')) {
      console.error('Error creating bucket:', error);
    }
  }
}

export async function uploadSkinImageForAnalysis(userId: string, file: File): Promise<string> {
  try {
    console.log('Uploading skin image for dermatology analysis');
    
    // Ensure bucket exists (only creates if needed)
    await ensureStorageBucket();

    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `dermatology/${userId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('ai_analysis_images')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Error uploading skin image:', uploadError);
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    // SECURITY: Use signed URL with 24 hour expiration for HIPAA/PDPA compliance
    const { data, error: urlError } = await supabase.storage
      .from('ai_analysis_images')
      .createSignedUrl(filePath, 86400); // 24 hour expiration

    if (urlError || !data?.signedUrl) {
      console.error('Error creating signed URL:', urlError);
      throw new Error('Failed to create secure access URL');
    }

    console.log('Skin image uploaded successfully with signed URL');
    return data.signedUrl;
  } catch (error) {
    console.error('Error in uploadSkinImageForAnalysis:', error);
    throw error;
  }
}

export interface SaveAnalysisParams {
  imageUrl: string;
  bodyLocation: string;
  aiModel: string;
  skinCondition: string;
  confidenceScore: number;
  aiDiagnoses: any;
}

export async function saveDermatologyAnalysis(
  userId: string,
  params: SaveAnalysisParams
): Promise<DermatologyAnalysis | null> {
  try {
    console.log('Saving dermatology analysis to database');
    
    const { data, error } = await supabase
      .from('ai_dermatology_analyses')
      .insert({
        user_id: userId,
        image_url: params.imageUrl,
        body_location: params.bodyLocation,
        ai_model: params.aiModel,
        skin_condition: params.skinCondition,
        confidence_score: params.confidenceScore,
        ai_diagnoses: params.aiDiagnoses,
        pytorch_enhanced: false
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving dermatology analysis:', error);
      throw error;
    }

    console.log('Dermatology analysis saved successfully:', data);
    return data;
  } catch (error) {
    console.error('Error in saveDermatologyAnalysis:', error);
    throw error;
  }
}
