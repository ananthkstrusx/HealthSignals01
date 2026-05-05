
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TranscriptionSegment } from '@/hooks/useConsultationRecordings';

interface TranscriptionViewerProps {
  transcriptionText?: string;
  transcriptionSegments: TranscriptionSegment[];
  loadingTranscription: boolean;
}

export const TranscriptionViewer: React.FC<TranscriptionViewerProps> = ({
  transcriptionText,
  transcriptionSegments,
  loadingTranscription,
}) => {
  const formatTimestamp = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="mt-4 border-t pt-4">
      <Tabs defaultValue="full" className="w-full">
        <TabsList>
          <TabsTrigger value="full">Full Transcription</TabsTrigger>
          <TabsTrigger value="segments">Timed Segments</TabsTrigger>
        </TabsList>
        
        <TabsContent value="full" className="mt-4">
          <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
            {loadingTranscription ? (
              <div className="text-center text-muted-foreground">
                Loading transcription...
              </div>
            ) : transcriptionText ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {transcriptionText}
              </p>
            ) : (
              <div className="text-center text-muted-foreground">
                No transcription available
              </div>
            )}
          </div>
        </TabsContent>
        
        <TabsContent value="segments" className="mt-4">
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {loadingTranscription ? (
              <div className="text-center text-muted-foreground">
                Loading segments...
              </div>
            ) : transcriptionSegments.length > 0 ? (
              transcriptionSegments.map((segment) => (
                <div key={segment.id} className="border-l-4 border-united-navy/20 dark:border-united-gold/30 pl-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-united-navy dark:text-united-gold font-mono">
                      {formatTimestamp(segment.start_time_seconds)}
                    </span>
                    {segment.speaker_name && (
                      <span className="text-xs bg-united-navy/10 text-united-navy dark:bg-united-gold/20 dark:text-united-gold px-2 py-1 rounded">
                        {segment.speaker_name}
                        {segment.speaker_role && ` (${segment.speaker_role})`}
                      </span>
                    )}
                    {segment.confidence_score && (
                      <span className="text-xs text-gray-500">
                        {Math.round(segment.confidence_score * 100)}% confidence
                      </span>
                    )}
                  </div>
                  <p className="text-sm">{segment.segment_text}</p>
                </div>
              ))
            ) : (
              <div className="text-center text-muted-foreground">
                No transcription segments available
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
