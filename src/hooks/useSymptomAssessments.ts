import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface SymptomAssessment {
  id: string;
  user_id: string;
  assessment_date: string;
  // Use the actual database fields instead of generic 'symptoms'
  heart_symptoms?: 'Yes' | 'No';
  heart_symptoms_details?: string;
  liver_disease_details?: string;
  prediabetes_symptoms?: string;
  copd_symptoms?: string;
  ckd_symptoms?: string;
  severity_score?: number;
  notes?: string;
  urgency_level?: string;
  ai_analysis?: any;
  confidence_score?: number;
  created_at: string;
  updated_at: string;
}

export const useSymptomAssessments = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [assessments, setAssessments] = useState<SymptomAssessment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAssessments = async () => {
    if (!user?.id) {
      console.log('No user ID found, skipping assessment fetch');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Fetching symptom assessments for user:', user.id);
      
      const { data, error } = await supabase
        .from('symptom_assessments_prescreening')
        .select('*')
        .eq('user_id', user.id)
        .order('assessment_date', { ascending: false });

      if (error) {
        console.error('Error fetching symptom assessments:', error);
        throw error;
      }

      console.log('Symptom assessments retrieved:', data);
      console.log('Number of assessments found:', data?.length || 0);
      
      // Transform the data to match our interface
      const transformedData = (data || []).map(item => ({
        ...item,
        // Keep all existing fields from database
      })) as SymptomAssessment[];
      
      setAssessments(transformedData);
    } catch (error: any) {
      console.error('Error in fetchAssessments:', error);
      toast({
        title: 'Error',
        description: `Failed to load symptom assessments: ${error.message}`,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      console.log('User ID changed, fetching assessments...');
      fetchAssessments();
    } else {
      console.log('No user ID, clearing assessments...');
      setAssessments([]);
      setLoading(false);
    }
  }, [user?.id]);

  return {
    assessments,
    loading,
    refreshAssessments: fetchAssessments
  };
};
