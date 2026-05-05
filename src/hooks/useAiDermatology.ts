
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { 
  DermatologyAnalysis, 
  getUserDermatologyAnalyses,
  uploadSkinImageForAnalysis,
  saveDermatologyAnalysis
} from '@/services/aiDermatologyService';
import { performOnDeviceSkinAnalysis, ProgressCallback } from '@/services/dermatology';
import { isValidUUID } from '@/utils/validation';
import { toast } from 'sonner';

export function useAiDermatology() {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState<DermatologyAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStatus, setAnalysisStatus] = useState('');
  
  const safeUserId = user?.id && isValidUUID(user.id) ? user.id : undefined;
  
  const fetchAnalyses = useCallback(async () => {
    if (!safeUserId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    
    try {
      const data = await getUserDermatologyAnalyses(safeUserId);
      setAnalyses(data);
    } catch (err) {
      console.error('Error fetching dermatology analyses:', err);
      setError('Failed to load dermatology analyses');
      toast.error('Failed to load previous analyses');
    } finally {
      setLoading(false);
    }
  }, [safeUserId]);
  
  useEffect(() => {
    fetchAnalyses();
  }, [fetchAnalyses]);
  
  const handleSkinImageUpload = async (file: File) => {
    if (!safeUserId) {
      toast.error('Please sign in to upload images');
      return null;
    }
    setUploading(true);
    setError(null);
    
    try {
      const imageUrl = await uploadSkinImageForAnalysis(safeUserId, file);
      setUploading(false);
      return imageUrl;
    } catch (err) {
      console.error('Error uploading skin image:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to upload skin image';
      setError(errorMessage);
      toast.error(errorMessage);
      setUploading(false);
      return null;
    }
  };

  const progressCallback: ProgressCallback = (progress, status) => {
    setAnalysisProgress(progress);
    setAnalysisStatus(status);
  };
  
  const handleSkinImageAnalysis = async (
    imageUrlOrFile: string | File,
    bodyLocation: string,
    aiModel: string = 'Forecura Skin AI',
    metadata?: {
      patientAge?: string;
      patientGender?: string;
      fitzpatrickType?: string;
      symptoms?: string;
      knownAllergies?: string;
    },
    storageUrl?: string
  ) => {
    if (!safeUserId) {
      toast.error('Please sign in to analyze images');
      return null;
    }
    setAnalyzing(true);
    setError(null);
    setAnalysisProgress(0);
    setAnalysisStatus('Starting analysis...');
    
    try {
      // Perform on-device analysis using the image (File or data URL)
      const analysisResults = await performOnDeviceSkinAnalysis({
        imageSource: imageUrlOrFile,
        bodyLocation,
        metadata,
        onProgress: progressCallback
      });

      setAnalysisStatus('Saving results...');

      // Use the storage URL for saving (if provided), otherwise use the input
      const imageUrlForStorage = storageUrl || (typeof imageUrlOrFile === 'string' ? imageUrlOrFile : '');

      // Save results to database
      const savedAnalysis = await saveDermatologyAnalysis(safeUserId, {
        imageUrl: imageUrlForStorage,
        bodyLocation,
        aiModel: analysisResults.aiModel,
        skinCondition: analysisResults.skinCondition,
        confidenceScore: analysisResults.overallConfidence,
        aiDiagnoses: {
          primaryDiagnosis: analysisResults.primaryDiagnosis,
          differentialDiagnoses: analysisResults.differentialDiagnoses,
          clinicalNotes: analysisResults.clinicalNotes,
          recommendations: analysisResults.recommendations,
          followUpActions: analysisResults.followUpActions,
          requiresProfessionalReview: analysisResults.requiresProfessionalReview,
          processingMetadata: analysisResults.processingMetadata
        }
      });

      if (savedAnalysis) {
        setAnalyses(prev => [savedAnalysis, ...prev]);
        toast.success('Skin analysis completed successfully');
      }
      
      setAnalyzing(false);
      setAnalysisProgress(100);
      setAnalysisStatus('Complete');
      return savedAnalysis;
    } catch (err) {
      console.error('Error analyzing skin image:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to analyze skin image';
      setError(errorMessage);
      toast.error(errorMessage);
      setAnalyzing(false);
      setAnalysisProgress(0);
      setAnalysisStatus('');
      return null;
    }
  };
  
  return {
    analyses,
    loading,
    error,
    uploading,
    analyzing,
    analysisProgress,
    analysisStatus,
    handleSkinImageUpload,
    handleSkinImageAnalysis,
    refreshAnalyses: fetchAnalyses,
  };
}
