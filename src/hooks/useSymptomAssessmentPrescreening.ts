
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

export interface SymptomAssessmentPrescreening {
  id: string;
  user_id: string;
  heart_symptoms?: 'Yes' | 'No';
  heart_symptoms_details?: string;
  liver_disease_years?: number;
  liver_disease_details?: string;
  prediabetes_symptoms?: 'Positive' | 'Negative';
  prediabetes_symptoms_details?: string[];
  copd_symptoms?: string;
  ckd_symptoms?: string;
  urgency_level?: string;
  notes?: string;
  assessment_date: string;
  created_at: string;
  updated_at: string;
}

export const useSymptomAssessmentPrescreening = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [assessments, setAssessments] = useState<SymptomAssessmentPrescreening[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAssessments = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('symptom_assessments_prescreening')
        .select('*')
        .eq('user_id', user.id)
        .order('assessment_date', { ascending: false });
        
      if (error) throw error;
      setAssessments(data || []);
    } catch (error: any) {
      console.error('Error fetching symptom assessments:', error);
      toast({
        title: 'Error',
        description: `Failed to load symptom assessments: ${error.message}`,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const addAssessment = async (assessment: Omit<SymptomAssessmentPrescreening, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user) return null;
    
    try {
      const { data, error } = await supabase
        .from('symptom_assessments_prescreening')
        .insert([{
          ...assessment,
          user_id: user.id
        }])
        .select()
        .single();
        
      if (error) throw error;
      
      toast({
        title: 'Success',
        description: 'Symptom assessment saved successfully'
      });
      
      await fetchAssessments();
      return data;
    } catch (error: any) {
      console.error('Error adding symptom assessment:', error);
      toast({
        title: 'Error',
        description: `Failed to save symptom assessment: ${error.message}`,
        variant: 'destructive'
      });
      return null;
    }
  };

  useEffect(() => {
    if (user) {
      fetchAssessments();
    }
  }, [user]);

  return {
    assessments,
    loading,
    addAssessment,
    refreshAssessments: fetchAssessments
  };
};
