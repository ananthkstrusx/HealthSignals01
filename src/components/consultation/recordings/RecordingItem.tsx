
import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Play, Download, FileText, Clock } from 'lucide-react';
import { ConsultationRecording } from '@/hooks/useConsultationRecordings';
import { format } from 'date-fns';

interface RecordingItemProps {
  recording: ConsultationRecording;
  onViewTranscription: (recordingId: string) => void;
}

export const RecordingItem: React.FC<RecordingItemProps> = ({
  recording,
  onViewTranscription,
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800';
      case 'processing': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'expired': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTranscriptionStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'Unknown';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${remainingSeconds}s`;
    }
    return `${minutes}m ${remainingSeconds}s`;
  };

  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-medium">
            Consultation - {format(new Date(recording.created_at), 'MMM dd, yyyy')}
          </h4>
          <p className="text-sm text-muted-foreground">
            Teams Meeting ID: {recording.teams_meeting_id}
          </p>
          {recording.recording_duration_seconds && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
              <Clock className="h-3 w-3" />
              Duration: {formatDuration(recording.recording_duration_seconds)}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Badge className={getStatusColor(recording.recording_status)}>
            {recording.recording_status}
          </Badge>
          <Badge className={getTranscriptionStatusColor(recording.transcription_status)}>
            Transcription: {recording.transcription_status}
          </Badge>
        </div>
      </div>

      <div className="flex gap-2">
        {recording.recording_status === 'available' && recording.recording_url && (
          <>
            <Button size="sm" variant="outline">
              <Play className="h-3 w-3 mr-1" />
              Play Recording
            </Button>
            <Button size="sm" variant="outline">
              <Download className="h-3 w-3 mr-1" />
              Download
            </Button>
          </>
        )}
        
        {recording.transcription_status === 'completed' && (
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => onViewTranscription(recording.id)}
          >
            <FileText className="h-3 w-3 mr-1" />
            View Transcription
          </Button>
        )}
      </div>
    </div>
  );
};
