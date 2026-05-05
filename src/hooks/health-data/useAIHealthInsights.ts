import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export interface HealthScore {
  label: string;
  value: number;
  icon: string;
  color: string;
}

export interface AIHealthInsightsData {
  overallHealth: number;
  heartHealth: number;
  brainHealth: number;
  activityLevel: number;
  llmInsights?: {
    userGuidance: string;
    clinicianSummary: string;
    alerts: string[];
  };
  timestamp?: string;
  hasData: boolean;
}

export const useAIHealthInsights = () => {
  const { user } = useAuth();
  const [insights, setInsights] = useState<AIHealthInsightsData>({
    overallHealth: 0, heartHealth: 0, brainHealth: 0, activityLevel: 0, hasData: false
  });
  const [isLoading, setIsLoading] = useState(false);

  const loadInsights = async () => {
    // Legacy vitalFusionStorage removed — stub until AcuVital pipeline provides insights
    setIsLoading(false);
  };

  useEffect(() => { loadInsights(); }, [user?.id]);

  return { insights, isLoading, refreshInsights: loadInsights };
};
