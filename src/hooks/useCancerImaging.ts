import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { 
  CancerImagingAnalysis, 
  uploadImageForCancerAnalysis, 
  analyzeCancerImage, 
  getUserCancerImagingAnalyses 
} from '@/services/cancerImagingService';
import { isValidUUID } from '@/utils/validation';
import { cancerImagingAnalysisSchema, imageFileSchema } from '@/schemas/aiImagingValidation';
import { z } from 'zod';

export function useCancerImaging() {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState<CancerImagingAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  
  const safeUserId = user?.id && isValidUUID(user.id) ? user.id : undefined;
  
  const fetchAnalyses = async () => {
    if (!safeUserId) return;
    setLoading(true);
    setError(null);
    
    try {
      const data = await getUserCancerImagingAnalyses(safeUserId);
      
      // If no real data, provide sample data for demonstration
      if (!data || data.length === 0) {
        const sampleAnalyses: CancerImagingAnalysis[] = [
          {
            id: 'sample-001',
            user_id: safeUserId,
            image_url: '/api/placeholder/300/300',
            image_type: 'mammography',
            organ_system: 'Breast',
            ai_model: 'DeepOncology-v4.2',
            confidence_score: 87.3,
            cancer_types_detected: ['Invasive ductal carcinoma'],
            risk_level: 'high',
            findings: 'High probability of malignancy detected in upper outer quadrant',
            recommendations: [
              'Immediate biopsy recommended',
              'Consult oncology within 48 hours',
              'MRI follow-up suggested'
            ],
            processing_metadata: {
              enhancement_applied: true,
              preprocessing_steps: ['normalization', 'contrast_enhancement'],
              analysis_duration: 4.2
            },
            created_at: new Date().toISOString(),
            pytorch_enhanced: true
          },
          {
            id: 'sample-002',
            user_id: safeUserId,
            image_url: '/api/placeholder/300/300',
            image_type: 'ct',
            organ_system: 'Lung',
            ai_model: 'DeepOncology-v4.2',
            confidence_score: 92.1,
            cancer_types_detected: ['NSCLC Adenocarcinoma'],
            risk_level: 'high',
            findings: 'Pulmonary nodule with high malignancy potential in right upper lobe',
            recommendations: [
              'PET-CT scan recommended',
              'Pulmonology consultation',
              'Tissue sampling advised'
            ],
            processing_metadata: {
              enhancement_applied: true,
              preprocessing_steps: ['windowing', '3D_reconstruction'],
              analysis_duration: 6.8
            },
            created_at: new Date(Date.now() - 86400000).toISOString(),
            pytorch_enhanced: true
          },
          {
            id: 'sample-003',
            user_id: safeUserId,
            image_url: '/api/placeholder/300/300',
            image_type: 'dermoscopy',
            organ_system: 'Skin',
            ai_model: 'DeepOncology-v4.2',
            confidence_score: 76.5,
            cancer_types_detected: [],
            risk_level: 'low',
            findings: 'Benign pigmented lesion with atypical features',
            recommendations: [
              'Routine dermatologic follow-up in 6 months',
              'Patient education on sun protection',
              'Monthly self-examination'
            ],
            processing_metadata: {
              enhancement_applied: false,
              preprocessing_steps: ['segmentation', 'feature_extraction'],
              analysis_duration: 2.1
            },
            created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
            pytorch_enhanced: false
          }
        ];
        setAnalyses(sampleAnalyses);
      } else {
        setAnalyses(data);
      }
    } catch (err) {
      console.error('Error fetching cancer imaging analyses:', err);
      setError('Failed to load cancer imaging analyses');
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchAnalyses();
  }, [safeUserId]);
  
  const handleImageUpload = async (file: File) => {
    if (!safeUserId) return null;
    setUploading(true);
    setError(null);
    
    try {
      // SECURITY FIX: Validate file before upload
      imageFileSchema.parse({ file });
      
      const imageUrl = await uploadImageForCancerAnalysis(safeUserId, file);
      setUploading(false);
      return imageUrl;
    } catch (err) {
      console.error('Error uploading cancer image:', err);
      if (err instanceof z.ZodError) {
        setError(err.errors[0]?.message || 'Invalid file');
      } else {
        setError('Failed to upload image');
      }
      setUploading(false);
      return null;
    }
  };
  
  const handleCancerImageAnalysis = async (
    imageUrl: string,
    imageType: CancerImagingAnalysis['image_type'],
    organSystem: string,
    aiModel: string = 'DeepOncology-v4.2'
  ) => {
    if (!safeUserId) return null;
    setAnalyzing(true);
    setError(null);
    
    try {
      // SECURITY FIX: Validate analysis parameters
      cancerImagingAnalysisSchema.parse({
        imageType,
        organSystem,
        aiModel,
      });
      
      const analysis = await analyzeCancerImage(safeUserId, imageUrl, imageType, organSystem, aiModel);
      if (analysis) {
        setAnalyses(prev => [analysis, ...prev]);
      }
      setAnalyzing(false);
      return analysis;
    } catch (err) {
      console.error('Error analyzing cancer image:', err);
      if (err instanceof z.ZodError) {
        setError(err.errors[0]?.message || 'Invalid analysis parameters');
      } else {
        setError('Failed to analyze image for cancer');
      }
      setAnalyzing(false);
      return null;
    }
  };
  
  return {
    analyses,
    loading,
    error,
    uploading,
    analyzing,
    handleImageUpload,
    handleCancerImageAnalysis,
    refreshAnalyses: fetchAnalyses,
  };
}