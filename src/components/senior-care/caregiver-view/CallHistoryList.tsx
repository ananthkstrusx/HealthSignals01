import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Phone, Video, MessageSquare, Clock, Play, FileText } from 'lucide-react';
import { useCommunicationLogs } from '@/hooks/useCommunicationLogs';
import { useConsultationRecordings } from '@/hooks/useConsultationRecordings';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TranscriptionViewer } from '@/components/consultation/recordings/TranscriptionViewer';
import { ScrollArea } from '@/components/ui/scroll-area';

interface CallHistoryListProps {
  seniorId: string;
}

export const CallHistoryList: React.FC<CallHistoryListProps> = ({ seniorId }) => {
  const { logs, isLoading } = useCommunicationLogs(seniorId);
  const { recordings, getTranscriptionSegments } = useConsultationRecordings();
  const [selectedTranscription, setSelectedTranscription] = useState<string | null>(null);
  const [transcriptionSegments, setTranscriptionSegments] = useState<any[]>([]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'video_call':
        return <Video className="h-4 w-4" />;
      case 'voice_call':
        return <Phone className="h-4 w-4" />;
      case 'message':
        return <MessageSquare className="h-4 w-4" />;
      default:
        return <Phone className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500/10 text-green-700 dark:text-green-400';
      case 'ongoing':
        return 'bg-blue-500/10 text-blue-700 dark:text-blue-400';
      case 'missed':
        return 'bg-red-500/10 text-red-700 dark:text-red-400';
      case 'declined':
        return 'bg-orange-500/10 text-orange-700 dark:text-orange-400';
      default:
        return 'bg-gray-500/10 text-gray-700 dark:text-gray-400';
    }
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const handleViewTranscription = async (recordingId: string) => {
    const segments = await getTranscriptionSegments(recordingId);
    setTranscriptionSegments(segments);
    setSelectedTranscription(recordingId);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8">
          <p className="text-center text-muted-foreground">Loading call history...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <span>Call History & Recordings</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px] pr-4">
            {logs.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No call history available</p>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => {
                  const recording = recordings.find(r => r.appointment_id === log.id);
                  
                  return (
                    <div
                      key={log.id}
                      className="p-3 rounded-lg border bg-card space-y-2"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          {getIcon(log.communication_type)}
                          <div>
                            <p className="text-sm font-medium capitalize">
                              {log.communication_type.replace('_', ' ')}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(log.started_at), 'MMM d, yyyy h:mm a')}
                            </p>
                          </div>
                        </div>
                        <Badge className={getStatusColor(log.status)} variant="secondary">
                          {log.status}
                        </Badge>
                      </div>

                      {log.duration_seconds && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>Duration: {formatDuration(log.duration_seconds)}</span>
                        </div>
                      )}

                      {recording && (
                        <div className="flex gap-2 pt-2 border-t">
                          {recording.recording_url && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              onClick={() => window.open(recording.recording_url, '_blank')}
                            >
                              <Play className="h-3 w-3 mr-1" />
                              Play
                            </Button>
                          )}
                          {recording.transcription_status === 'completed' && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1"
                              onClick={() => handleViewTranscription(recording.id)}
                            >
                              <FileText className="h-3 w-3 mr-1" />
                              Transcript
                            </Button>
                          )}
                        </div>
                      )}

                      {log.notes && (
                        <p className="text-xs text-muted-foreground pt-2 border-t">
                          {log.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Transcription Dialog */}
      <Dialog open={!!selectedTranscription} onOpenChange={() => setSelectedTranscription(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Call Transcription</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[60vh]">
            <TranscriptionViewer
              transcriptionSegments={transcriptionSegments}
              loadingTranscription={false}
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
};
