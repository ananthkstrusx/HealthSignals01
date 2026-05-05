import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileVideo, FileText, Download, Play, Clock, Calendar } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

interface Recording {
  id: string;
  appointment_id: string;
  recording_url: string | null;
  recording_status: string;
  transcription_text: string | null;
  transcription_status: string;
  recording_duration_seconds: number | null;
  recording_started_at: string | null;
  created_at: string;
}

interface ConsultationRecordingsPanelProps {
  appointmentId?: string;
  patientId?: string;
  physicianId?: string;
}

export const ConsultationRecordingsPanel: React.FC<ConsultationRecordingsPanelProps> = ({
  appointmentId,
  patientId,
  physicianId,
}) => {
  const { toast } = useToast();
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecording, setSelectedRecording] = useState<Recording | null>(null);

  useEffect(() => {
    fetchRecordings();
  }, [appointmentId, patientId, physicianId]);

  const fetchRecordings = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('teams_consultation_recordings')
        .select('*')
        .order('created_at', { ascending: false });

      if (appointmentId) {
        query = query.eq('appointment_id', appointmentId);
      } else if (patientId) {
        query = query.eq('patient_id', patientId);
      } else if (physicianId) {
        query = query.eq('physician_id', physicianId);
      }

      const { data, error } = await query;

      if (error) throw error;

      setRecordings(data || []);
    } catch (error) {
      console.error('Error fetching recordings:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch consultation recordings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      available: 'default',
      processing: 'secondary',
      recording: 'secondary',
      failed: 'destructive',
      expired: 'outline',
      pending: 'outline',
    };

    return (
      <Badge variant={variants[status] || 'outline'}>
        {status}
      </Badge>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">Loading recordings...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileVideo className="h-5 w-5" />
          Consultation Recordings
        </CardTitle>
      </CardHeader>
      <CardContent>
        {recordings.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileVideo className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No recordings available</p>
          </div>
        ) : (
          <ScrollArea className="h-[400px]">
            <div className="space-y-3">
              {recordings.map((recording) => (
                <Card key={recording.id} className="border-primary/20">
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <FileVideo className="h-4 w-4 text-primary" />
                            <span className="font-medium">Consultation Recording</span>
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(recording.created_at).toLocaleDateString()}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDuration(recording.recording_duration_seconds)}
                            </div>
                          </div>
                        </div>
                        <div className="space-y-1">
                          {getStatusBadge(recording.recording_status)}
                        </div>
                      </div>

                      {recording.transcription_status === 'completed' && recording.transcription_text && (
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <div className="flex items-center gap-2 mb-2">
                            <FileText className="h-4 w-4" />
                            <span className="text-sm font-medium">Transcription Available</span>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {recording.transcription_text}
                          </p>
                        </div>
                      )}

                      <div className="flex gap-2">
                        {recording.recording_url && recording.recording_status === 'available' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(recording.recording_url!, '_blank')}
                            className="flex-1"
                          >
                            <Play className="h-3 w-3 mr-2" />
                            Play Recording
                          </Button>
                        )}
                        
                        {recording.transcription_status === 'completed' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedRecording(recording)}
                            className="flex-1"
                          >
                            <FileText className="h-3 w-3 mr-2" />
                            View Transcript
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};
