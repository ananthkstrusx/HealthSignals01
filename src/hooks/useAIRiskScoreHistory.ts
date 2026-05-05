
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { 
  saveRiskScore, 
  getRiskScoreHistory, 
  getLastThreeScoresByDisease,
  CreateRiskScoreData,
  AIRiskScoreHistory 
} from '@/services/aiRiskScoreHistoryService';

export function useAIRiskScoreHistory() {
  const { user } = useAuth();
  const [scoresByDisease, setScoresByDisease] = useState<Record<string, AIRiskScoreHistory[]>>({});
  const [isLoading, setIsLoading] = useState(true);

  const fetchScoresByDisease = async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);
      const scores = await getLastThreeScoresByDisease(user.id);
      console.log('Fetched scores by disease:', scores);
      setScoresByDisease(scores);
    } catch (error) {
      console.error('Error fetching scores by disease:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addScore = async (scoreData: Omit<CreateRiskScoreData, 'user_id'> & { assessment_date?: string }) => {
    if (!user?.id) return null;

    try {
      // Always use current date/time for new assessments, ignoring any passed assessment_date
      const currentDateTime = new Date();
      const currentDateISO = currentDateTime.toISOString();
      
      const dataWithCurrentDate = {
        ...scoreData,
        user_id: user.id,
        assessment_date: currentDateISO // Force current date/time
      };

      console.log('Adding score with current date/time:', dataWithCurrentDate);

      const savedScore = await saveRiskScore(dataWithCurrentDate);
      
      if (savedScore) {
        console.log('Score saved successfully, refreshing data...');
        // Refresh the scores after adding
        await fetchScoresByDisease();
      }
      
      return savedScore;
    } catch (error) {
      console.error('Error adding score:', error);
      return null;
    }
  };

  useEffect(() => {
    fetchScoresByDisease();
  }, [user?.id]);

  return {
    scoresByDisease,
    isLoading,
    addScore,
    refetch: fetchScoresByDisease
  };
}
