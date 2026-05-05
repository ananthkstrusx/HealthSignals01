
import React from 'react';
import { Button } from '@/components/ui/button';
import { Calendar, Video, ExternalLink } from 'lucide-react';

interface MeetingActionsProps {
  meetingUrl?: string;
  meetingStatus: 'pending' | 'active' | 'ended';
  onGenerateMeeting: () => void;
  onStartMeeting: () => void;
  onEndMeeting: () => void;
  platform?: 'teams' | 'google_meet';
}

export const MeetingActions: React.FC<MeetingActionsProps> = ({
  meetingUrl,
  meetingStatus,
  onGenerateMeeting,
  onStartMeeting,
  onEndMeeting,
  platform = 'teams',
}) => {
  const platformName = platform === 'teams' ? 'Teams Meeting' : 'Google Meet';

  if (!meetingUrl) {
    return (
      <Button onClick={onGenerateMeeting} className="flex-1">
        <Calendar className="h-4 w-4 mr-2" />
        Generate {platformName}
      </Button>
    );
  }

  if (meetingStatus === 'pending') {
    return (
      <Button onClick={onStartMeeting} className="flex-1">
        <Video className="h-4 w-4 mr-2" />
        Start Consultation
      </Button>
    );
  }

  if (meetingStatus === 'active') {
    return (
      <>
        <Button variant="outline" onClick={() => window.open(meetingUrl, '_blank')}>
          <ExternalLink className="h-4 w-4 mr-2" />
          Join Meeting
        </Button>
        <Button variant="destructive" onClick={onEndMeeting}>
          End Meeting
        </Button>
      </>
    );
  }

  return (
    <Button disabled variant="secondary" className="flex-1">
      Meeting Completed
    </Button>
  );
};
