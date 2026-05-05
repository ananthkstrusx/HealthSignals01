
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Play, Download, FileText, Calendar, Clock, Video } from 'lucide-react';
import { useConsultationRecordings } from '@/hooks/useConsultationRecordings';
import { format } from 'date-fns';

export const ConsultationRecordingsCard: React.FC = () => {
  const { recordings, loading } = useConsultationRecordings();
  const [selectedRecording, setSelectedRecording] = useState<string | null>(null);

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
      case 'processing': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading consultation recordings...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="h-5 w-5" />
          Consultation Recordings & Transcriptions
        </CardTitle>
      </CardHeader>
      <CardContent>
        {recordings.length === 0 ? (
          <div className="text-center py-8">
            <Video className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No recordings available</h3>
            <p className="text-muted-foreground">
              Consultation recordings will appear here after your virtual appointments.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {recordings.map((recording) => (
              <Card key={recording.id} className="border">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium">Consultation Recording</h4>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(recording.created_at), 'MMM dd, yyyy')}
                        </div>
                        {recording.recording_duration_seconds && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(recording.recording_duration_seconds)}
                          </div>
                        )}
                      </div>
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
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="recording" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="recording">Recording</TabsTrigger>
                      <TabsTrigger value="transcription">Transcription</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="recording" className="space-y-4">
                      {recording.recording_status === 'available' && recording.recording_url ? (
                        <div className="space-y-3">
                          <div className="flex gap-2">
                            <Button 
                              onClick={() => window.open(recording.recording_url, '_blank')}
                              className="flex items-center gap-2"
                            >
                              <Play className="h-4 w-4" />
                              Play Recording
                            </Button>
                            <Button 
                              variant="outline"
                              onClick={() => {
                                const link = document.createElement('a');
                                link.href = recording.recording_url!;
                                link.download = `consultation-${recording.id}.mp4`;
                                link.click();
                              }}
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Download
                            </Button>
                          </div>
                          
                          {recording.recording_url && (
                            <div className="aspect-video bg-black rounded-lg overflow-hidden">
                              <video 
                                controls 
                                className="w-full h-full"
                                src={recording.recording_url}
                              >
                                Your browser does not support the video tag.
                              </video>
                            </div>
                          )}
                        </div>
                      ) : recording.recording_status === 'processing' ? (
                        <div className="text-center py-4">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                          <p className="text-sm text-muted-foreground">Recording is being processed...</p>
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          <p className="text-sm text-muted-foreground">
                            Recording is {recording.recording_status}
                          </p>
                        </div>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="transcription" className="space-y-4">
                      {recording.transcription_status === 'completed' && recording.transcription_text ? (
                        <div className="space-y-3">
                          <div className="flex justify-end">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                const blob = new Blob([recording.transcription_text!], { type: 'text/plain' });
                                const url = URL.createObjectURL(blob);
                                const link = document.createElement('a');
                                link.href = url;
                                link.download = `transcription-${recording.id}.txt`;
                                link.click();
                                URL.revokeObjectURL(url);
                              }}
                            >
                              <FileText className="h-4 w-4 mr-2" />
                              Download Transcript
                            </Button>
                          </div>
                          
                          <div className="bg-gray-50 border rounded-lg p-4 max-h-64 overflow-y-auto">
                            <pre className="whitespace-pre-wrap text-sm">
                              {recording.transcription_text}
                            </pre>
                          </div>
                        </div>
                      ) : recording.transcription_status === 'processing' ? (
                        <div className="text-center py-4">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                          <p className="text-sm text-muted-foreground">Transcription is being processed...</p>
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          <p className="text-sm text-muted-foreground">
                            Transcription is {recording.transcription_status}
                          </p>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
