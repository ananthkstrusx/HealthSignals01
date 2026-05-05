import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Video, Clock, Shield, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface PatientJoinCallCardProps {
  meetingUrl: string;
  physicianName: string;
  scheduledTime: string;
  isRecordingEnabled: boolean;
}

export const PatientJoinCallCard: React.FC<PatientJoinCallCardProps> = ({
  meetingUrl,
  physicianName,
  scheduledTime,
  isRecordingEnabled,
}) => {
  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5 text-primary" />
          Video Consultation
        </CardTitle>
        <CardDescription>
          Join your scheduled consultation with {physicianName}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span>Scheduled: {new Date(scheduledTime).toLocaleString()}</span>
        </div>

        {isRecordingEnabled && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Recording Notice:</strong> This consultation will be recorded and transcribed
              for your medical records. By joining, you consent to recording.
            </AlertDescription>
          </Alert>
        )}

        <div className="p-4 bg-muted rounded-lg space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Shield className="h-4 w-4 text-success" />
            <span className="font-medium">Secure & Private</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Your consultation is protected with end-to-end encryption and complies with
            HIPAA and PDPA regulations.
          </p>
        </div>

        <Button
          onClick={() => window.open(meetingUrl, '_blank')}
          className="w-full"
          size="lg"
        >
          <Video className="h-5 w-5 mr-2" />
          Join Video Consultation
        </Button>

        <p className="text-xs text-center text-muted-foreground">
          Please ensure your camera and microphone are working before joining
        </p>
      </CardContent>
    </Card>
  );
};
