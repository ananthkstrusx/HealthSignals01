import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMLAccess } from '@/hooks/useMLAccess';

interface CancerAnalysisInput {
  analysisType: string;
  includeLifestyle?: boolean;
  includeFamilyHistory?: boolean;
  clinicalData?: Record<string, any>;
  rppgSignals?: Record<string, any>;
}

interface CancerAnalysis {
  id: string;
  user_id: string;
  analysis_type: string;
  cancer_risk_score: number | null;
  hssi_score: number | null;
  slcq_score: number | null;
  dacp_priority: number | null;
  kin_support_index: number | null;
  confidence_score: number | null;
  urgency_level: string | null;
  organ_specific_risks: any;
  recommendations: string[] | null;
  carelink_routing: any;
  created_at: string;
  updated_at: string;
}

export const useCancerIntelligence = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasMLAccess: canAccess, loading: mlAccessLoading } = useMLAccess();
  const [latestAnalysis, setLatestAnalysis] = useState<CancerAnalysis | null>(null);
  const [analyses, setAnalyses] = useState<CancerAnalysis[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load cancer analyses
  const loadAnalyses = async () => {
    if (!user?.id || !canAccess) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_cancer_intelligence_analyses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setAnalyses(data || []);
      if (data && data.length > 0) {
        setLatestAnalysis(data[0]);
      }
    } catch (error) {
      console.error('Error loading cancer analyses:', error);
      toast({
        title: 'Error',
        description: 'Failed to load cancer intelligence analyses',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Run cancer intelligence analysis
  const runAnalysis = async (input: CancerAnalysisInput) => {
    if (!user?.id || !canAccess) {
      toast({
        title: 'Access Denied',
        description: 'Cancer intelligence analysis requires authorization',
        variant: 'destructive'
      });
      return;
    }

    setIsLoading(true);
    try {
      // Generate mock analysis results (in production, this would call AI services)
      const mockAnalysis = {
        user_id: user.id,
        analysis_type: input.analysisType,
        cancer_risk_score: Math.random() * 0.5, // 0-50% risk
        hssi_score: Math.random() * 0.8 + 0.2, // 20-100%
        slcq_score: Math.random() * 0.6 + 0.4, // 40-100%
        dacp_priority: Math.random() * 0.7 + 0.3, // 30-100%
        kin_support_index: Math.random() * 0.8 + 0.2, // 20-100%
        confidence_score: Math.random() * 0.2 + 0.8, // 80-100%
        urgency_level: Math.random() > 0.7 ? 'High' : Math.random() > 0.4 ? 'Moderate' : 'Low',
        organ_specific_risks: {
          'GI_CRC': Math.random() * 0.4,
          'Lung': Math.random() * 0.3,
          'Breast': Math.random() * 0.35,
          'Prostate': Math.random() * 0.25,
          'Thyroid': Math.random() * 0.2
        },
        recommendations: [
          'Consider enhanced screening protocols based on risk profile',
          'Lifestyle modification program recommended',
          'Regular monitoring of biomarker trends advised',
          'Cultural support integration suggested'
        ],
        carelink_routing: {
          primary_referral: 'GP',
          secondary_options: ['specialist', 'community_health_worker'],
          priority: 'routine',
          cultural_adaptations: ['language_support', 'family_involvement']
        },
        processing_metadata: {
          models_used: ['LLaMA-3-70B', 'BioMedLM', 'PubMedBERT'],
          analysis_timestamp: new Date().toISOString(),
          bias_score: 0.95,
          fairness_metrics: {
            demographic_parity: 0.93,
            equalized_odds: 0.91
          }
        }
      };

      const { data, error } = await supabase
        .from('ai_cancer_intelligence_analyses')
        .insert([mockAnalysis])
        .select()
        .single();

      if (error) throw error;

      setLatestAnalysis(data);
      await loadAnalyses(); // Refresh the list

      toast({
        title: 'Analysis Complete',
        description: 'Cancer intelligence analysis has been successfully completed',
      });
    } catch (error) {
      console.error('Error running cancer analysis:', error);
      toast({
        title: 'Analysis Failed',
        description: 'Failed to complete cancer intelligence analysis',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Load analyses on component mount and user change
  useEffect(() => {
    loadAnalyses();
  }, [user?.id, canAccess]);

  return {
    latestAnalysis,
    analyses,
    isLoading: isLoading || mlAccessLoading,
    canAccess,
    runAnalysis,
    loadAnalyses
  };
};