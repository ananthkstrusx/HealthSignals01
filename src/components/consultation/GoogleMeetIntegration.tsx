
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Video } from 'lucide-react';
import { MeetingStatusBadge } from './teams/MeetingStatusBadge';
import { MeetingSettings } from './teams/MeetingSettings';
import { RecordingAlert } from './teams/RecordingAlert';
import { MeetingActions } from './teams/MeetingActions';
import { useGoogleMeetState } from './google-meet/useGoogleMeetState';

interface GoogleMeetIntegrationProps {
  appointmentId?: string;
  meetingUrl?: string;
  autoRecord?: boolean;
  autoTranscribe?: boolean;
}

export const GoogleMeetIntegration: React.FC<GoogleMeetIntegrationProps> = ({
  appointmentId,
  meetingUrl,
  autoRecord = true,
  autoTranscribe = true,
}) => {
  const {
    meetingStatus,
    recordingEnabled,
    transcriptionEnabled,
    meetingStartTime,
    generateGoogleMeet,
    startMeeting,
    endMeeting,
  } = useGoogleMeetState(appointmentId, autoRecord, autoTranscribe);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5" />
          Google Meet Integration
        </CardTitle>
        <CardDescription>
          Manage video consultation with Google Meet recording and transcription
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <MeetingStatusBadge status={meetingStatus} startTime={meetingStartTime} />

        <MeetingSettings 
          recordingEnabled={recordingEnabled} 
          transcriptionEnabled={transcriptionEnabled} 
        />

        <RecordingAlert show={recordingEnabled} />

        <div className="flex gap-2">
          <MeetingActions
            meetingUrl={meetingUrl}
            meetingStatus={meetingStatus}
            onGenerateMeeting={generateGoogleMeet}
            onStartMeeting={() => startMeeting(meetingUrl)}
            onEndMeeting={endMeeting}
            platform="google_meet"
          />
        </div>

        {meetingUrl && (
          <div className="text-xs text-muted-foreground break-all">
            Meeting URL: {meetingUrl}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
