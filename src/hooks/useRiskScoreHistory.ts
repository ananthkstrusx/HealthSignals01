
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

export interface RiskScoreHistoryItem {
  id: string;
  disease_type: string;
  risk_score: number;
  confidence_score?: number;
  assessment_date: string;
  recommendations?: string[];
  created_at: string;
}

export function useRiskScoreHistory() {
  const { user } = useAuth();
  const [riskScoreHistory, setRiskScoreHistory] = useState<Record<string, RiskScoreHistoryItem[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Helper function to safely convert Json to string array
  const jsonToStringArray = (jsonData: any): string[] => {
    if (!jsonData) return [];
    if (Array.isArray(jsonData)) {
      return jsonData.map(item => String(item));
    }
    return [];
  };

  useEffect(() => {
    const fetchRiskScoreHistory = async () => {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        
        const historyData: Record<string, RiskScoreHistoryItem[]> = {};

        // Fetch AI Risk Score History (for CVD, liver, prediabetes, CKD)
        const { data: aiRiskHistory } = await supabase
          .from('ai_risk_score_history')
          .select('*')
          .eq('user_id', user.id)
          .order('assessment_date', { ascending: false })
          .limit(10);

        if (aiRiskHistory) {
          aiRiskHistory.forEach(item => {
            if (!historyData[item.disease_type]) {
              historyData[item.disease_type] = [];
            }
            if (historyData[item.disease_type].length < 3) {
              historyData[item.disease_type].push({
                id: item.id,
                disease_type: item.disease_type,
                risk_score: item.risk_score,
                confidence_score: item.confidence_score,
                assessment_date: item.assessment_date,
                recommendations: jsonToStringArray(item.recommendations),
                created_at: item.created_at
              });
            }
          });
        }

        // Fetch real COPD data from copd_risk_scores table
        const { data: copdRiskScores } = await supabase
          .from('copd_risk_scores')
          .select('*')
          .eq('user_id', user.id)
          .order('assessment_date', { ascending: false })
          .limit(3);

        if (copdRiskScores && copdRiskScores.length > 0) {
          historyData['copd'] = copdRiskScores.map(item => ({
            id: item.id,
            disease_type: 'copd',
            risk_score: item.risk_score,
            confidence_score: item.confidence_score,
            assessment_date: item.assessment_date,
            recommendations: [], // COPD risk scores don't have recommendations field
            created_at: item.created_at
          }));
        }

        // If no COPD data in copd_risk_scores, check apollo_risk_assessments
        if (!historyData['copd'] || historyData['copd'].length === 0) {
          const { data: apolloAssessments } = await supabase
            .from('apollo_risk_assessments')
            .select('*')
            .eq('user_id', user.id)
            .eq('assessment_type', 'copd')
            .order('created_at', { ascending: false })
            .limit(3);

          if (apolloAssessments && apolloAssessments.length > 0) {
            historyData['copd'] = apolloAssessments.map(item => ({
              id: item.id,
              disease_type: 'copd',
              risk_score: item.risk_score,
              confidence_score: item.confidence_score,
              assessment_date: item.created_at,
              recommendations: jsonToStringArray(item.recommendations),
              created_at: item.created_at
            }));
          }
        }

        console.log('Fetched risk score history:', historyData);
        setRiskScoreHistory(historyData);
      } catch (err) {
        console.error('Error fetching risk score history:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch risk score history');
      } finally {
        setIsLoading(false);
      }
    };

    fetchRiskScoreHistory();
  }, [user?.id]);

  return {
    riskScoreHistory,
    isLoading,
    error
  };
}
