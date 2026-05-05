import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Video, Phone, Calendar, Clock } from 'lucide-react';
import { useTeamsVideoCall } from '@/hooks/useTeamsVideoCall';
import { TeamsRecordingControls } from './TeamsRecordingControls';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface PhysicianTeamsCallManagerProps {
  appointmentId: string;
  patientName: string;
  patientEmail?: string;
  appointmentDateTime: string;
}

export const PhysicianTeamsCallManager: React.FC<PhysicianTeamsCallManagerProps> = ({
  appointmentId,
  patientName,
  patientEmail,
  appointmentDateTime,
}) => {
  const { loading, callState, startCall, startRecording, stopRecording, endCall } = useTeamsVideoCall();
  const [showConsentAlert, setShowConsentAlert] = useState(false);

  const handleStartCall = async () => {
    setShowConsentAlert(true);
    
    const appointmentDate = new Date(appointmentDateTime);
    const endDate = new Date(appointmentDate.getTime() + 60 * 60 * 1000); // 1 hour duration

    const result = await startCall(
      appointmentId,
      `Consultation with ${patientName}`,
      appointmentDate.toISOString(),
      endDate.toISOString(),
      patientEmail
    );

    if (result.success && result.meetingUrl) {
      // Open Teams meeting in new tab
      window.open(result.meetingUrl, '_blank');
    }
  };

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5 text-primary" />
          Teams Video Consultation
        </CardTitle>
        <CardDescription>
          Initiate and manage video calls with automatic recording and transcription
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {showConsentAlert && (
          <Alert>
            <AlertDescription>
              <strong>Recording Notice:</strong> This consultation will be recorded and transcribed for medical records.
              Patient has been informed and provides consent by joining the call.
            </AlertDescription>
          </Alert>
        )}

        {!callState.isInCall ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Patient: {patientName}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Scheduled: {new Date(appointmentDateTime).toLocaleString()}</span>
            </div>
            
            <Button
              onClick={handleStartCall}
              disabled={loading}
              className="w-full"
              size="lg"
            >
              <Video className="h-5 w-5 mr-2" />
              {loading ? 'Starting Call...' : 'Start Video Consultation'}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-success/10 rounded-lg border border-success/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 bg-success rounded-full animate-pulse" />
                  <span className="font-medium text-success">Call Active</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {callState.callStartTime && 
                    `Started ${new Date(callState.callStartTime).toLocaleTimeString()}`
                  }
                </span>
              </div>
            </div>

            <TeamsRecordingControls
              isRecording={callState.isRecording}
              onStartRecording={startRecording}
              onStopRecording={stopRecording}
              disabled={loading}
            />

            <div className="flex gap-2">
              {callState.meetingUrl && (
                <Button
                  variant="outline"
                  onClick={() => window.open(callState.meetingUrl!, '_blank')}
                  className="flex-1"
                >
                  <Video className="h-4 w-4 mr-2" />
                  Rejoin Meeting
                </Button>
              )}
              
              <Button
                variant="destructive"
                onClick={endCall}
                disabled={loading}
                className="flex-1"
              >
                <Phone className="h-4 w-4 mr-2" />
                End Call
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
