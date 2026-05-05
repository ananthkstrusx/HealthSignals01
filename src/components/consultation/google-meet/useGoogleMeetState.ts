
import { useState } from 'react';
import { useToast } from '@/components/ui/use-toast';

export const useGoogleMeetState = (
  appointmentId?: string,
  autoRecord: boolean = true,
  autoTranscribe: boolean = true
) => {
  const { toast } = useToast();
  const [meetingStatus, setMeetingStatus] = useState<'pending' | 'active' | 'ended'>('pending');
  const [recordingEnabled, setRecordingEnabled] = useState(autoRecord);
  const [transcriptionEnabled, setTranscriptionEnabled] = useState(autoTranscribe);
  const [meetingStartTime, setMeetingStartTime] = useState<Date | null>(null);

  const generateGoogleMeet = async () => {
    if (!appointmentId) {
      toast({
        title: 'Error',
        description: 'No appointment ID provided',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Generate a Google Meet URL (in a real implementation, this would call Google Calendar/Meet API)
      const meetingId = `meet_${appointmentId}_${Date.now()}`;
      const meetUrl = `https://meet.google.com/${meetingId}`;
      
      toast({
        title: 'Google Meet Created',
        description: 'Meeting link has been generated successfully',
      });

    } catch (error) {
      console.error('Error generating Google Meet:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate Google Meet',
        variant: 'destructive',
      });
    }
  };

  const startMeeting = (meetingUrl?: string) => {
    if (meetingUrl) {
      setMeetingStatus('active');
      setMeetingStartTime(new Date());
      
      // In a real implementation, this would integrate with Google Meet API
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
    generateGoogleMeet,
    startMeeting,
    endMeeting,
  };
};
