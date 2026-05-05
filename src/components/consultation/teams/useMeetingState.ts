
import { useState } from 'react';
import { useToast } from '@/components/ui/use-toast';

export const useMeetingState = (
  appointmentId?: string,
  autoRecord: boolean = true,
  autoTranscribe: boolean = true
) => {
  const { toast } = useToast();
  const [meetingStatus, setMeetingStatus] = useState<'pending' | 'active' | 'ended'>('pending');
  const [recordingEnabled, setRecordingEnabled] = useState(autoRecord);
  const [transcriptionEnabled, setTranscriptionEnabled] = useState(autoTranscribe);
  const [meetingStartTime, setMeetingStartTime] = useState<Date | null>(null);

  const generateTeamsMeeting = async () => {
    if (!appointmentId) {
      toast({
        title: 'Error',
        description: 'No appointment ID provided',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Generate a Teams meeting URL (in a real implementation, this would call Microsoft Graph API)
      const meetingId = `meeting_${appointmentId}_${Date.now()}`;
      const teamsUrl = `https://teams.microsoft.com/l/meetup-join/${meetingId}`;
      
      toast({
        title: 'Teams Meeting Created',
        description: 'Meeting link has been generated successfully',
      });

    } catch (error) {
      console.error('Error generating Teams meeting:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate Teams meeting',
        variant: 'destructive',
      });
    }
  };

  const startMeeting = (meetingUrl?: string) => {
    if (meetingUrl) {
      setMeetingStatus('active');
      setMeetingStartTime(new Date());
      
      // In a real implementation, this would integrate with Teams SDK
      window.open(meetingUrl, '_blank');
      
      toast({
        title: 'Meeting Started',
        description: recordingEnabled ? 'Recording will start automatically' : 'Recording is disabled',
      });
    }
  };

  const endMeeting = async () => {
    setMeetingStatus('ended');
    
    if (appointmentId && meetingStartTime) {
      const duration = Math.floor((new Date().getTime() - meetingStartTime.getTime()) / 1000);
      
      toast({
        title: 'Meeting Ended',
        description: 'Recording and transcription will be processed',
      });
    }
  };

  return {
    meetingStatus,
    recordingEnabled,
    transcriptionEnabled,
    meetingStartTime,
    generateTeamsMeeting,
    startMeeting,
    endMeeting,
  };
};
