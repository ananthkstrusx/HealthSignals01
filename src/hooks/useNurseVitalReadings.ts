import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface NurseVitalReading {
  id: string;
  senior_id: string;
  recorded_by: string;
  recorder_name: string;
  reading_date: string;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  heart_rate?: number;
  respiratory_rate?: number;
  temperature?: number;
  oxygen_saturation?: number;
  blood_glucose?: number;
  weight?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export const useNurseVitalReadings = (seniorId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [readings, setReadings] = useState<NurseVitalReading[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReadings = async () => {
    if (!seniorId) {
      setReadings([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('nurse_vital_readings')
        .select('*')
        .eq('senior_id', seniorId)
        .order('reading_date', { ascending: false })
        .limit(50);

      if (error) throw error;
      setReadings(data || []);
    } catch (error: any) {
      console.error('Error fetching vital readings:', error);
      toast({
        title: 'Error',
        description: 'Failed to load vital readings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addReading = async (reading: Omit<NurseVitalReading, 'id' | 'recorded_by' | 'recorder_name' | 'created_at' | 'updated_at'>) => {
    if (!user) return null;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('contact_email')
        .eq('id', user.id)
        .single();

      const { data, error } = await supabase
        .from('nurse_vital_readings')
        .insert({
          ...reading,
          recorded_by: user.id,
          recorder_name: profile?.contact_email || user.email || 'Unknown',
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Vital reading recorded successfully',
      });

      await fetchReadings();
      return data;
    } catch (error: any) {
      console.error('Error adding vital reading:', error);
      toast({
        title: 'Error',
        description: 'Failed to record vital reading',
        variant: 'destructive',
      });
      return null;
    }
  };

  useEffect(() => {
    fetchReadings();
  }, [seniorId]);

  return {
    readings,
    loading,
    addReading,
    refetch: fetchReadings,
  };
};
