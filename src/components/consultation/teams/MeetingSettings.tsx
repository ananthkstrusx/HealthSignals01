
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Mic, Video, FileText } from 'lucide-react';

interface MeetingSettingsProps {
  recordingEnabled: boolean;
  transcriptionEnabled: boolean;
}

export const MeetingSettings: React.FC<MeetingSettingsProps> = ({
  recordingEnabled,
  transcriptionEnabled,
}) => {
  return (
    <div className="flex gap-2 flex-wrap">
      <Badge variant={recordingEnabled ? "default" : "outline"} className="flex items-center gap-1">
        <Video className="h-3 w-3" />
        Recording {recordingEnabled ? 'Enabled' : 'Disabled'}
      </Badge>
      <Badge variant={transcriptionEnabled ? "default" : "outline"} className="flex items-center gap-1">
        <FileText className="h-3 w-3" />
        Transcription {transcriptionEnabled ? 'Enabled' : 'Disabled'}
      </Badge>
    </div>
  );
};
