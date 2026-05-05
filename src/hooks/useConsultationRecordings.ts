
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export interface ConsultationRecording {
  id: string;
  appointment_id: string;
  teams_meeting_id: string;
  recording_url?: string | null;
  recording_status: 'pending' | 'recording' | 'processing' | 'available' | 'failed' | 'expired';
  transcription_text?: string | null;
  transcription_status: 'pending' | 'processing' | 'completed' | 'failed';
  recording_duration_seconds?: number | null;
  created_at: string;
}

export interface TranscriptionSegment {
  id: string;
  speaker_name?: string;
  speaker_role?: string;
  segment_text: string;
  start_time_seconds: number;
  end_time_seconds: number;
  confidence_score?: number;
}

export const useConsultationRecordings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [recordings, setRecordings] = useState<ConsultationRecording[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecordings = async () => {
    if (!user) return;

    try {
      // Fetch real recordings from database
      const { data, error } = await supabase
        .from('teams_consultation_recordings')
        .select('*')
        .or(`patient_id.eq.${user.id},physician_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setRecordings((data || []) as ConsultationRecording[]);
    } catch (error) {
      console.error('Error fetching consultation recordings:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch consultation recordings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getTranscriptionSegments = async (recordingId: string): Promise<TranscriptionSegment[]> => {
    try {
      // Fetch real transcription segments
      const { data, error } = await supabase
        .from('teams_transcription_segments')
        .select('*')
        .eq('recording_id', recordingId)
        .order('start_time_seconds', { ascending: true });

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching transcription segments:', error);
      return [];
    }
  };

  const updateRecordingStatus = async (recordingId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('teams_consultation_recordings')
        .update({ recording_status: status })
        .eq('id', recordingId);

      if (error) throw error;
      
      // Refresh recordings
      fetchRecordings();
    } catch (error) {
      console.error('Error updating recording status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update recording status',
        variant: 'destructive',
      });
    }
  };

  useEffect(() => {
    fetchRecordings();
  }, [user]);

  return {
    recordings,
    loading,
    fetchRecordings,
    getTranscriptionSegments,
    updateRecordingStatus,
  };
};
