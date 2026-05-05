import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface WoundSessionWithDetails {
  id: string;
  patient_id: string;
  user_id: string;
  session_timestamp: string;
  location_on_body: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  patient_name?: string;
  area_cm2?: number;
  push_score?: number;
  infection_risk?: 'high' | 'medium' | 'low';
  healing_trajectory?: string;
}

export const useWoundSessions = (patientId?: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['wound-sessions', user?.id, patientId],
    queryFn: async () => {
      if (!user?.id) return [];

      let query = supabase
        .from('wound_sessions')
        .select(`
          *,
          wound_patients!inner (
            full_name
          ),
          wound_ai_results (
            area_cm2,
            push_score,
            infection_risk_score,
            healing_trajectory
          )
        `)
        .eq('user_id', user.id)
        .order('session_timestamp', { ascending: false })
        .limit(50);

      if (patientId) {
        query = query.eq('patient_id', patientId);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Transform data to include flattened fields
      return (data || []).map((session: any) => {
        const aiResult = session.wound_ai_results?.[0];
        const infectionScore = aiResult?.infection_risk_score;
        
        let infectionRisk: 'high' | 'medium' | 'low' = 'low';
        if (infectionScore !== null && infectionScore !== undefined) {
          if (infectionScore >= 0.7) infectionRisk = 'high';
          else if (infectionScore >= 0.4) infectionRisk = 'medium';
        }

        return {
          id: session.id,
          patient_id: session.patient_id,
          user_id: session.user_id,
          session_timestamp: session.session_timestamp,
          location_on_body: session.location_on_body,
          notes: session.notes,
          created_at: session.created_at,
          updated_at: session.updated_at,
          patient_name: session.wound_patients?.full_name || 'Unknown Patient',
          area_cm2: aiResult?.area_cm2 || null,
          push_score: aiResult?.push_score || null,
          infection_risk: infectionRisk,
          healing_trajectory: aiResult?.healing_trajectory || 'unknown',
        };
      });
    },
    enabled: !!user?.id,
  });
};

export const useWoundSession = (sessionId: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['wound-session', sessionId],
    queryFn: async () => {
      if (!sessionId || !user?.id) return null;

      const { data: session, error: sessionError } = await supabase
        .from('wound_sessions')
        .select(`
          *,
          wound_patients (
            full_name,
            age,
            sex,
            comorbidities
          )
        `)
        .eq('id', sessionId)
        .single();

      if (sessionError) throw sessionError;

      // Fetch AI result for this session
      const { data: aiResults, error: aiError } = await supabase
        .from('wound_ai_results')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (aiError) throw aiError;

      // Fetch wound image
      const { data: images, error: imageError } = await supabase
        .from('wound_images')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(1);

      return {
        session,
        aiResult: aiResults?.[0] || null,
        image: images?.[0] || null,
      };
    },
    enabled: !!sessionId && !!user?.id,
  });
};
