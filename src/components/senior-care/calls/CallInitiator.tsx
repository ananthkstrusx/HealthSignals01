import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useTeamsIntegration } from '@/hooks/useTeamsIntegration';
import { Video, Phone, Mic, FileText, Users } from 'lucide-react';

interface CallInitiatorProps {
  callType: 'patient-to-care-team' | 'care-team-to-patient' | 'patient-to-family';
  recipientName?: string;
  recipientId?: string;
  patientId?: string;
  onCallStarted?: (callData: any) => void;
}

export const CallInitiator: React.FC<CallInitiatorProps> = ({
  callType,
  recipientName,
  recipientId,
  patientId,
  onCallStarted,
}) => {
  const { toast } = useToast();
  const { createTeamsMeeting, loading, isConnected } = useTeamsIntegration();
  const [enableRecording, setEnableRecording] = useState(callType !== 'patient-to-family');
  const [enableTranscription, setEnableTranscription] = useState(callType !== 'patient-to-family');

  const getCallTitle = () => {
    switch (callType) {
      case 'patient-to-care-team':
        return 'Call Care Team';
      case 'care-team-to-patient':
        return 'Call Patient';
      case 'patient-to-family':
        return 'Call Family Member';
      default:
        return 'Start Call';
    }
  };

  const getCallDescription = () => {
    const isClinical = callType !== 'patient-to-family';
    return isClinical 
      ? 'Clinical encounter - Recording and transcription available'
      : 'Family call - Recording disabled for privacy';
  };

  const handleStartCall = async () => {
    if (!isConnected) {
      toast({
        title: 'Teams Not Configured',
        description: 'Please configure Microsoft Teams credentials in settings first',
        variant: 'destructive',
      });
      return;
    }

    const subject = `${getCallTitle()} - ${recipientName || 'Meeting'}`;
    const startDateTime = new Date().toISOString();
    const endDateTime = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour from now

    const meetingData = await createTeamsMeeting(
      crypto.randomUUID(),
      subject,
      startDateTime,
      endDateTime
    );

    if (meetingData) {
      const callData = {
        ...meetingData,
        recordingEnabled: enableRecording,
        transcriptionEnabled: enableTranscription,
        callType,
        recipientId,
        patientId,
      };

      onCallStarted?.(callData);

      // Open meeting in new window
      window.open(meetingData.joinUrl, '_blank');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5" />
          {getCallTitle()}
        </CardTitle>
        <CardDescription>{getCallDescription()}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {recipientName && (
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">Recipient: <strong>{recipientName}</strong></span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Badge variant={isConnected ? 'default' : 'destructive'}>
            {isConnected ? 'Teams Connected' : 'Teams Not Configured'}
          </Badge>
        </div>

        {callType !== 'patient-to-family' && (
          <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
            <h4 className="text-sm font-medium">Clinical Encounter Settings</h4>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4" />
                <Label htmlFor="recording" className="text-sm">Enable Recording</Label>
              </div>
              <Switch
                id="recording"
                checked={enableRecording}
                onCheckedChange={setEnableRecording}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <Label htmlFor="transcription" className="text-sm">Enable Transcription</Label>
              </div>
              <Switch
                id="transcription"
                checked={enableTranscription}
                onCheckedChange={setEnableTranscription}
              />
            </div>
          </div>
        )}

        {callType === 'patient-to-family' && (
          <div className="p-3 bg-info/10 text-info rounded-md text-sm">
            Recording and transcription are disabled for family calls to protect privacy
          </div>
        )}

        <Button
          onClick={handleStartCall}
          disabled={loading || !isConnected}
          className="w-full"
          size="lg"
        >
          <Phone className="h-4 w-4 mr-2" />
          {loading ? 'Starting Call...' : 'Start Video Call'}
        </Button>
      </CardContent>
    </Card>
  );
};
