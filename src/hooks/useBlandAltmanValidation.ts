
import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { BlandAltmanValidation, BlandAltmanResult } from '@/types/blandAltmanValidation';
import { calculateBlandAltmanMetrics } from '@/utils/blandAltmanCalculations';

export const useBlandAltmanValidation = (userId?: string) => {
  const [validations, setValidations] = useState<BlandAltmanValidation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchValidations = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('bland_altman_validations')
        .select('*')
        .eq('user_id', userId)
        .order('validation_date', { ascending: false });

      if (error) throw error;
      setValidations(data || []);
    } catch (error) {
      console.error('Error fetching validations:', error);
      toast({
        title: "Error",
        description: "Failed to load validation results",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [userId, toast]);

  const saveValidation = useCallback(async (
    biomarkerName: string,
    predictions: number[],
    references: number[],
    validationPrompt?: string
  ): Promise<BlandAltmanResult | null> => {
    if (!userId) return null;

    try {
      const metrics = calculateBlandAltmanMetrics(predictions, references);
      
      const { data, error } = await supabase
        .from('bland_altman_validations')
        .insert({
          user_id: userId,
          biomarker_name: biomarkerName,
          prediction_values: predictions,
          reference_values: references,
          mean_difference: metrics.mean_difference,
          std_difference: metrics.std_difference,
          upper_loa: metrics.upper_loa,
          lower_loa: metrics.lower_loa,
          correlation_coefficient: metrics.correlation_coefficient,
          sample_size: metrics.sample_size,
          validation_prompt: validationPrompt
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Validation Complete",
        description: `Bland-Altman analysis for ${biomarkerName} has been saved`,
      });

      await fetchValidations();
      return metrics;
    } catch (error) {
      console.error('Error saving validation:', error);
      toast({
        title: "Error",
        description: "Failed to save validation results",
        variant: "destructive"
      });
      return null;
    }
  }, [userId, toast, fetchValidations]);

  return {
    validations,
    isLoading,
    fetchValidations,
    saveValidation
  };
};
