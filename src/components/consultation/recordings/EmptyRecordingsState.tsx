
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText } from 'lucide-react';

export const EmptyRecordingsState: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Consultation Recordings
        </CardTitle>
        <CardDescription>
          No consultation recordings found. Recordings will appear here after video consultations.
        </CardDescription>
      </CardHeader>
    </Card>
  );
};
