
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface EnhancedVitalsReading {
  id: string;
  user_id: string;
  reading_date: string;
  heart_rate?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  respiratory_rate?: number;
  oxygen_saturation?: number;
  body_temperature?: number;
  heart_rate_variability?: number;
  pulse_pressure?: number;
  mean_arterial_pressure?: number;
  perfusion_index?: number;
  stress_level?: number;
  confidence_score: number;
  scan_duration: number;
  created_at: string;
  updated_at: string;
}

export const useEnhancedVitals = (userId?: string) => {
  const [readings, setReadings] = useState<EnhancedVitalsReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const fetchReadings = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('enhanced_vitals_readings')
        .select('*')
        .eq('user_id', userId)
        .order('reading_date', { ascending: false });

      if (error) {
        console.error('Error fetching vitals readings:', error);
        toast({
          title: "Error",
          description: "Failed to load vitals readings",
          variant: "destructive"
        });
        return;
      }

      setReadings(data || []);
    } catch (error) {
      console.error('Error in fetchReadings:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId, toast]);

  const addReading = useCallback(async (readingData: Partial<EnhancedVitalsReading>) => {
    if (!userId) return false;

    try {
      const newReading = {
        user_id: userId,
        reading_date: new Date().toISOString(),
        ...readingData
      };

      const { data, error } = await supabase
        .from('enhanced_vitals_readings')
        .insert([newReading])
        .select()
        .single();

      if (error) {
        console.error('Error adding vitals reading:', error);
        toast({
          title: "Error",
          description: "Failed to save vitals reading",
          variant: "destructive"
        });
        return false;
      }

      setReadings(prev => [data, ...prev]);
      toast({
        title: "Success",
        description: "Vitals reading saved successfully"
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
