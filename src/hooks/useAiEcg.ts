
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { EcgAnalysis, getUserEcgAnalyses, analyzeEcg } from '@/services/aiEcgService';
import { isValidUUID } from '@/utils/validation';

export function useAiEcg() {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState<EcgAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  
  const safeUserId = user?.id && isValidUUID(user.id) ? user.id : undefined;
  
  const fetchAnalyses = async () => {
    if (!safeUserId) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      console.log('Fetching ECG analyses for user:', safeUserId);
      const data = await getUserEcgAnalyses(safeUserId);
      console.log('Fetched analyses:', data.length);
      setAnalyses(data);
    } catch (err) {
      console.error('Error fetching ECG analyses:', err);
      setError('Failed to load ECG analyses');
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchAnalyses();
  }, [safeUserId]);
  
  const handleEcgAnalysis = async (
    ecgData: Record<string, any>,
    ecgType: EcgAnalysis['ecg_type'],
    aiModel: string = 'PyTorch-ECG-v4.1'
  ) => {
    if (!safeUserId) {
      setError('User not authenticated');
      return null;
    }
    
    setAnalyzing(true);
    setError(null);
    
    try {
      console.log('Starting ECG analysis:', { ecgType, aiModel });
      const analysis = await analyzeEcg(safeUserId, ecgData, ecgType, aiModel);
      
      if (analysis) {
        console.log('Analysis completed, updating state');
        setAnalyses(prev => [analysis, ...prev]);
      }
      
      return analysis;
    } catch (err) {
      console.error('Error analyzing ECG:', err);
      setError('Failed to analyze ECG');
      return null;
    } finally {
      setAnalyzing(false);
    }
  };
  
  // Generate simulated ECG data for testing
  const generateSimulatedEcgData = (leadCount: number) => {
    const data: Record<string, number[]> = {};
    const sampleCount = 250; // 5 seconds at 50Hz
    
    for (let i = 1; i <= leadCount; i++) {
      const leadData = Array(sampleCount).fill(0).map((_, idx) => {
        // Simple sine wave with some noise to simulate ECG
        const baseSignal = Math.sin(idx * 0.1) * 0.5;
        const noise = (Math.random() * 0.2 - 0.1);
        const qrsComplex = idx % 50 === 25 ? 1.0 : 0; // Simulate QRS spikes
        return baseSignal + noise + qrsComplex;
      });
      data[`lead${i}`] = leadData;
    }
    
    return data;
  };
  
  return {
    analyses,
    loading,
    error,
    analyzing,
    handleEcgAnalysis,
    refreshAnalyses: fetchAnalyses,
    generateSimulatedEcgData,
  };
}
