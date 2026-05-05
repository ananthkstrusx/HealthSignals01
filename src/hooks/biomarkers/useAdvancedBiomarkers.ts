
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface AdvancedBiomarkersReading {
  id: string;
  user_id: string;
  reading_date: string;
  hemoglobin?: number;
  hematocrit?: number;
  hba1c?: number;
  blood_glucose?: number;
  total_cholesterol?: number;
  ldl_cholesterol?: number;
  hdl_cholesterol?: number;
  triglycerides?: number;
  bilirubin?: number;
  albumin?: number;
  creatinine?: number;
  blood_urea_nitrogen?: number;
  stpi_score?: number;
  melanin_index?: number;
  custom_biomarker_index?: number;
  inflammatory_markers: Record<string, any>;
  metabolic_markers: Record<string, any>;
  confidence_score: number;
  processing_metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export const useAdvancedBiomarkers = (userId?: string) => {
  const [readings, setReadings] = useState<AdvancedBiomarkersReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const fetchReadings = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('advanced_biomarkers_readings')
        .select('*')
        .eq('user_id', userId)
        .order('reading_date', { ascending: false });

      if (error) {
        console.error('Error fetching biomarkers readings:', error);
        toast({
          title: "Error",
          description: "Failed to load biomarkers readings",
          variant: "destructive"
        });
        return;
      }

      // Convert the Supabase data to our expected format
      const formattedData: AdvancedBiomarkersReading[] = (data || []).map(item => ({
        ...item,
        inflammatory_markers: (item.inflammatory_markers as Record<string, any>) || {},
        metabolic_markers: (item.metabolic_markers as Record<string, any>) || {},
        processing_metadata: (item.processing_metadata as Record<string, any>) || {}
      }));

      setReadings(formattedData);
    } catch (error) {
      console.error('Error in fetchReadings:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId, toast]);

  const addReading = useCallback(async (readingData: Partial<AdvancedBiomarkersReading>) => {
    if (!userId) return false;

    try {
      const newReading = {
        user_id: userId,
        reading_date: new Date().toISOString(),
        inflammatory_markers: readingData.inflammatory_markers || {},
        metabolic_markers: readingData.metabolic_markers || {},
        processing_metadata: readingData.processing_metadata || {},
        confidence_score: readingData.confidence_score || 85,
        ...readingData
      };

      const { data, error } = await supabase
        .from('advanced_biomarkers_readings')
        .insert([newReading])
        .select()
        .single();

      if (error) {
        console.error('Error adding biomarkers reading:', error);
        toast({
          title: "Error",
          description: "Failed to save biomarkers reading",
          variant: "destructive"
        });
        return false;
      }

      // Format the returned data
      const formattedData: AdvancedBiomarkersReading = {
        ...data,
        inflammatory_markers: (data.inflammatory_markers as Record<string, any>) || {},
        metabolic_markers: (data.metabolic_markers as Record<string, any>) || {},
        processing_metadata: (data.processing_metadata as Record<string, any>) || {}
      };

      setReadings(prev => [formattedData, ...prev]);
      toast({
        title: "Success",
        description: "Biomarkers reading saved successfully"
      });
      return true;
    } catch (error) {
      console.error('Error in addReading:', error);
      return false;
    }
  }, [userId, toast]);

  useEffect(() => {
    fetchReadings();
  }, [fetchReadings]);

  return {
    readings,
    isLoading,
    addReading,
    refetchReadings: fetchReadings
  };
};
