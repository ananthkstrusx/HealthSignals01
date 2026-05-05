import React from 'react';
import { Button } from '@/components/ui/button';
import { Circle, Square, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface TeamsRecordingControlsProps {
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  disabled?: boolean;
}

export const TeamsRecordingControls: React.FC<TeamsRecordingControlsProps> = ({
  isRecording,
  onStartRecording,
  onStopRecording,
  disabled,
}) => {
  return (
    <div className="space-y-3">
      {isRecording && (
        <Alert className="border-destructive/50 bg-destructive/10">
          <AlertCircle className="h-4 w-4 text-destructive" />
          <AlertDescription className="text-destructive">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 bg-destructive rounded-full animate-pulse" />
              <strong>Recording in Progress</strong>
            </div>
            This consultation is being recorded and transcribed for patient records.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex gap-2">
        {!isRecording ? (
          <Button
            onClick={onStartRecording}
            disabled={disabled}
            variant="default"
            className="flex-1"
          >
            <Circle className="h-4 w-4 mr-2 fill-current" />
            Start Recording
          </Button>
        ) : (
          <Button
            onClick={onStopRecording}
            disabled={disabled}
            variant="destructive"
            className="flex-1"
          >
            <Square className="h-4 w-4 mr-2" />
            Stop Recording
          </Button>
        )}
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Recordings are automatically transcribed and stored securely in patient records
      </p>
    </div>
  );
};
