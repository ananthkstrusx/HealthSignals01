import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/auth/AuthProvider';

export interface NeuropsychAssessment {
  id: string;
  user_id: string;
  patient_id?: string;
  assessment_type: 'facial' | 'speech' | 'eeg' | 'multimodal';
  assessment_date: string;
  
  // Data fields
  facial_data?: any;
  rppg_data?: any;
  emotion_map?: any;
  speech_audio_url?: string;
  speech_transcript?: string;
  speech_analysis?: any;
  eeg_data_url?: string;
  eeg_analysis?: any;
  
  // Scores
  mood_score?: number;
  cognitive_load?: number;
  focus_index?: number;
  anxiety_score?: number;
  depression_score?: number;
  
  // LLM results
  llm_clinical_summary?: string;
  llm_patient_summary?: string;
  llm_confidence?: number;
  llm_models_used?: string[];
  
  // Clinician
  clinician_notes?: string;
  clinician_approved: boolean;
  clinician_approved_at?: string;
  clinician_approved_by?: string;
  
  status: 'pending' | 'analyzed' | 'approved' | 'archived';
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export const useNeuropsychAssessments = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // FIXED: Use React Query for better iOS/Capacitor compatibility
  const { data: assessments = [], isLoading: loading, refetch } = useQuery({
    queryKey: ['neuropsych-assessments', user?.id],
    queryFn: async () => {
      if (!user?.id) {
        return [];
      }

      console.log('[iOS Debug] Fetching neuropsych assessments for user:', user.id);

      const { data, error } = await supabase
        .from('neuropsych_assessments')
        .select('*')
        .or(`user_id.eq.${user.id},patient_id.eq.${user.id}`)
        .order('assessment_date', { ascending: false });

      if (error) {
        console.error('[iOS Debug] Error fetching assessments:', error);
        throw error;
      }

      console.log('[iOS Debug] Fetched assessments:', data?.length || 0);
      return (data || []) as NeuropsychAssessment[];
    },
    enabled: !!user?.id,
    staleTime: 30000, // 30 seconds - helps with iOS background/foreground transitions
    retry: 3, // Retry failed requests - important for mobile networks
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
  });

  // FIXED: Use mutation for better error handling on iOS
  const createAssessmentMutation = useMutation({
    mutationFn: async (assessment: Omit<NeuropsychAssessment, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      console.log('[iOS Debug] Creating assessment:', assessment.assessment_type);

      const { data, error } = await supabase
        .from('neuropsych_assessments')
        .insert({
          user_id: user.id,
          ...assessment
        })
        .select()
        .single();

      if (error) {
        console.error('[iOS Debug] Error creating assessment:', error);
        throw error;
      }

      console.log('[iOS Debug] Assessment created:', data?.id);
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Assessment created",
        description: "New assessment has been created successfully"
      });
      queryClient.invalidateQueries({ queryKey: ['neuropsych-assessments'] });
    },
    onError: (error: Error) => {
      console.error('[iOS Debug] Create assessment error:', error);
      toast({
        title: "Error creating assessment",
        description: error.message || 'Unknown error',
        variant: "destructive"
      });
    }
  });

  const createAssessment = async (assessment: Omit<NeuropsychAssessment, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user?.id) {
      toast({
        title: "Authentication required",
        description: "Please sign in to create assessments",
        variant: "destructive"
      });
      return null;
    }

    try {
      return await createAssessmentMutation.mutateAsync(assessment);
    } catch (error) {
      return null;
    }
  };

  const updateAssessmentMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<NeuropsychAssessment> }) => {
      console.log('[iOS Debug] Updating assessment:', id);

      const { data, error } = await supabase
        .from('neuropsych_assessments')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('[iOS Debug] Error updating assessment:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      toast({
        title: "Assessment updated",
        description: "Assessment has been updated successfully"
      });
      queryClient.invalidateQueries({ queryKey: ['neuropsych-assessments'] });
    },
    onError: (error: Error) => {
      console.error('[iOS Debug] Update assessment error:', error);
      toast({
        title: "Error updating assessment",
        description: error.message || 'Unknown error',
        variant: "destructive"
      });
    }
  });

  const updateAssessment = async (id: string, updates: Partial<NeuropsychAssessment>) => {
    try {
      return await updateAssessmentMutation.mutateAsync({ id, updates });
    } catch (error) {
      return null;
    }
  };

  const approveAssessmentMutation = useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes?: string }) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      console.log('[iOS Debug] Approving assessment:', id);

      const { data, error } = await supabase
        .from('neuropsych_assessments')
        .update({
          clinician_approved: true,
          clinician_approved_at: new Date().toISOString(),
          clinician_approved_by: user.id,
          clinician_notes: notes,
          status: 'approved'
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('[iOS Debug] Error approving assessment:', error);
        throw error;
      }

      // Log approval action
      await supabase.from('neuropsych_audit_logs').insert({
        user_id: user.id,
        assessment_id: id,
        action: 'Assessment approved',
        action_type: 'approve',
        details: { notes }
      });

      return data;
    },
    onSuccess: () => {
      toast({
        title: "Assessment approved",
        description: "Assessment has been approved by clinician"
      });
      queryClient.invalidateQueries({ queryKey: ['neuropsych-assessments'] });
    },
    onError: (error: Error) => {
      console.error('[iOS Debug] Approve assessment error:', error);
      toast({
        title: "Error approving assessment",
        description: error.message || 'Unknown error',
        variant: "destructive"
      });
    }
  });

  const approveAssessment = async (id: string, notes?: string) => {
    if (!user?.id) return null;

    try {
      return await approveAssessmentMutation.mutateAsync({ id, notes });
    } catch (error) {
      return null;
    }
  };

  const deleteAssessmentMutation = useMutation({
    mutationFn: async (id: string) => {
      console.log('[iOS Debug] Deleting assessment:', id);

      const { error } = await supabase
        .from('neuropsych_assessments')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('[iOS Debug] Error deleting assessment:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: "Assessment deleted",
        description: "Assessment has been deleted successfully"
      });
      queryClient.invalidateQueries({ queryKey: ['neuropsych-assessments'] });
    },
    onError: (error: Error) => {
      console.error('[iOS Debug] Delete assessment error:', error);
      toast({
        title: "Error deleting assessment",
        description: error.message || 'Unknown error',
        variant: "destructive"
      });
    }
  });

  const deleteAssessment = async (id: string) => {
    try {
      await deleteAssessmentMutation.mutateAsync(id);
    } catch (error) {
      // Error already handled in onError
    }
  };

  const getAssessmentsByType = (type: NeuropsychAssessment['assessment_type']) => {
    return assessments.filter(a => a.assessment_type === type);
  };

  const getLatestAssessment = (type?: NeuropsychAssessment['assessment_type']) => {
    const filtered = type ? getAssessmentsByType(type) : assessments;
    return filtered.length > 0 ? filtered[0] : null;
  };

  const getAssessmentTrends = (type: NeuropsychAssessment['assessment_type'], limit = 3) => {
    return getAssessmentsByType(type).slice(0, limit);
  };

  return {
    assessments,
    loading,
    createAssessment,
    updateAssessment,
    approveAssessment,
    deleteAssessment,
    getAssessmentsByType,
    getLatestAssessment,
    getAssessmentTrends,
    refetch
  };
};
