import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface NeuroRiskData {
  alzheimersRisk: number;
  parkinsonsRisk: number;
  dementiaRisk: number;
  neurodegenerativeIndex: number;
}

interface InterpretationResult {
  interpretation: string;
  metadata: {
    model: string;
    timestamp: string;
    scores: NeuroRiskData;
  };
}

export function useNeuroRiskAIInterpretation() {
  const [isLoading, setIsLoading] = useState(false);
  const [interpretation, setInterpretation] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<InterpretationResult['metadata'] | null>(null);
  const { toast } = useToast();

  const generateInterpretation = useCallback(async (
    neuroRiskData: NeuroRiskData,
    userAge?: number,
    userGender?: string,
    additionalContext?: string
  ) => {
    setIsLoading(true);
    setInterpretation(null);
    setMetadata(null);

    try {
      console.log('Requesting AI interpretation for neuro-risk data:', neuroRiskData);

      const { data, error } = await supabase.functions.invoke('neuro-risk-ai-interpretation', {
        body: {
          neuroRiskData,
          userAge,
          userGender,
          additionalContext
        }
      });

      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      if (!data.interpretation) {
        throw new Error('No interpretation received from AI');
      }

      console.log('AI interpretation received successfully');
      setInterpretation(data.interpretation);
      setMetadata(data.metadata);

      toast({
        title: "AI Interpretation Generated",
        description: "Clinical insights are now available",
      });

      return data as InterpretationResult;

    } catch (error) {
      console.error('Failed to generate AI interpretation:', error);
      
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate interpretation';
      
      toast({
        title: "Interpretation Failed",
        description: errorMessage,
        variant: "destructive",
      });

      return null;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const clearInterpretation = useCallback(() => {
    setInterpretation(null);
    setMetadata(null);
  }, []);

  return {
    generateInterpretation,
    clearInterpretation,
    interpretation,
    metadata,
    isLoading,
  };
}
