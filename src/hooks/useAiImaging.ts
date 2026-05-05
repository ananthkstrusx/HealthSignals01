
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { ImagingAnalysis, getUserImagingAnalyses, uploadImageForAnalysis, analyzeImage } from '@/services/aiImagingService';
import { isValidUUID } from '@/utils/validation';
import { aiImagingAnalysisSchema, imageFileSchema } from '@/schemas/aiImagingValidation';
import { z } from 'zod';

export function useAiImaging() {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState<ImagingAnalysis[]>([]);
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
      const data = await getUserImagingAnalyses(safeUserId);
      setAnalyses(data);
    } catch (err) {
      console.error('Error fetching imaging analyses:', err);
      setError('Failed to load imaging analyses');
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
      
      const imageUrl = await uploadImageForAnalysis(safeUserId, file);
      setUploading(false);
      return imageUrl;
    } catch (err) {
      console.error('Error uploading image:', err);
      if (err instanceof z.ZodError) {
        setError(err.errors[0]?.message || 'Invalid file');
      } else {
        setError('Failed to upload image');
      }
      setUploading(false);
      return null;
    }
  };
  
  const handleImageAnalysis = async (
    imageUrl: string,
    imageType: ImagingAnalysis['image_type'],
    bodyPart: string,
    aiModel: string = 'DeepHealth'
  ) => {
    if (!safeUserId) return null;
    setAnalyzing(true);
    setError(null);
    
    try {
      // SECURITY FIX: Validate analysis parameters
      aiImagingAnalysisSchema.parse({
        imageType,
        bodyPart,
        aiModel,
      });
      
      const analysis = await analyzeImage(safeUserId, imageUrl, imageType, bodyPart, aiModel);
      if (analysis) {
        setAnalyses(prev => [analysis, ...prev]);
      }
      setAnalyzing(false);
      return analysis;
    } catch (err) {
      console.error('Error analyzing image:', err);
      if (err instanceof z.ZodError) {
        setError(err.errors[0]?.message || 'Invalid analysis parameters');
      } else {
        setError('Failed to analyze image');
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
    handleImageAnalysis,
    refreshAnalyses: fetchAnalyses,
  };
}
