import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface TeamsCallState {
  isInCall: boolean;
  isRecording: boolean;
  recordingId: string | null;
  meetingUrl: string | null;
  meetingId: string | null;
  callStartTime: Date | null;
}

export const useTeamsVideoCall = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [callState, setCallState] = useState<TeamsCallState>({
    isInCall: false,
    isRecording: false,
    recordingId: null,
    meetingUrl: null,
    meetingId: null,
    callStartTime: null,
  });

  const checkPhysicianRole = useCallback(async (): Promise<boolean> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    return roleData && ['physician', 'nurse', 'org_admin', 'super_user'].includes(roleData.role);
  }, []);

  const startCall = useCallback(async (
    appointmentId: string,
    subject: string,
    startDateTime: string,
    endDateTime: string,
    patientEmail?: string
  ): Promise<{ success: boolean; meetingUrl?: string; meetingId?: string }> => {
    try {
      setLoading(true);

      const isPhysician = await checkPhysicianRole();
      if (!isPhysician) {
        toast({
          title: 'Access Denied',
          description: 'Only physicians can initiate video calls',
          variant: 'destructive',
        });
        return { success: false };
      }

      // Create Teams meeting
      const { data, error } = await supabase.functions.invoke('teams-create-meeting', {
        body: {
          appointmentId,
          subject,
          startDateTime,
          endDateTime,
          patientEmail,
        },
      });

      if (error) throw error;

      // Create recording entry in database
      const { data: { user } } = await supabase.auth.getUser();
      const { data: appointment } = await supabase
        .from('appointments')
        .select('patient_id')
        .eq('id', appointmentId)
        .single();

      const { data: recordingData, error: recordingError } = await supabase
        .from('teams_consultation_recordings')
        .insert({
          appointment_id: appointmentId,
          patient_id: appointment?.patient_id,
          physician_id: user?.id,
          teams_meeting_id: data.onlineMeetingId,
          recording_status: 'pending',
          transcription_status: 'pending',
        })
        .select()
        .single();

      if (recordingError) {
        console.error('Error creating recording entry:', recordingError);
      }

      setCallState({
        isInCall: true,
        isRecording: false,
        recordingId: recordingData?.id || null,
        meetingUrl: data.joinUrl,
        meetingId: data.onlineMeetingId,
        callStartTime: new Date(),
      });

      toast({
        title: 'Call Started',
        description: 'Teams meeting created successfully',
      });

      return { success: true, meetingUrl: data.joinUrl, meetingId: data.onlineMeetingId };
    } catch (error) {
      console.error('Error starting call:', error);
      toast({
        title: 'Error',
        description: 'Failed to start video call',
        variant: 'destructive',
      });
      return { success: false };
    } finally {
      setLoading(false);
    }
  }, [checkPhysicianRole, toast]);

  const startRecording = useCallback(async (): Promise<boolean> => {
    if (!callState.recordingId || !callState.meetingId) {
      toast({
        title: 'Error',
        description: 'No active call to record',
        variant: 'destructive',
      });
      return false;
    }

    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke('teams-start-recording', {
        body: {
          recordingId: callState.recordingId,
          meetingId: callState.meetingId,
        },
      });

      if (error) throw error;

      setCallState(prev => ({ ...prev, isRecording: true }));

      toast({
        title: 'Recording Started',
        description: 'Video consultation is being recorded',
      });

      return true;
    } catch (error) {
      console.error('Error starting recording:', error);
      toast({
        title: 'Error',
        description: 'Failed to start recording',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [callState, toast]);

  const stopRecording = useCallback(async (): Promise<boolean> => {
    if (!callState.recordingId || !callState.meetingId) return false;

    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke('teams-stop-recording', {
        body: {
          recordingId: callState.recordingId,
          meetingId: callState.meetingId,
        },
      });

      if (error) throw error;

      setCallState(prev => ({ ...prev, isRecording: false }));

      toast({
        title: 'Recording Stopped',
        description: 'Processing recording and transcription...',
      });

      // Trigger async fetching of recording and transcription
      setTimeout(async () => {
        await supabase.functions.invoke('teams-get-recording', {
          body: {
            recordingId: callState.recordingId,
            meetingId: callState.meetingId,
          },
        });

        await supabase.functions.invoke('teams-get-transcription', {
          body: {
            recordingId: callState.recordingId,
            meetingId: callState.meetingId,
          },
        });
      }, 60000); // Wait 1 minute for Microsoft to process

      return true;
    } catch (error) {
      console.error('Error stopping recording:', error);
      toast({
        title: 'Error',
        description: 'Failed to stop recording',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [callState, toast]);

  const endCall = useCallback(async () => {
    if (callState.isRecording) {
      await stopRecording();
    }

    setCallState({
      isInCall: false,
      isRecording: false,
      recordingId: null,
      meetingUrl: null,
      meetingId: null,
      callStartTime: null,
    });

    toast({
      title: 'Call Ended',
      description: 'Video consultation completed',
    });
  }, [callState.isRecording, stopRecording, toast]);

  return {
    loading,
    callState,
    startCall,
    startRecording,
    stopRecording,
    endCall,
    checkPhysicianRole,
  };
};
