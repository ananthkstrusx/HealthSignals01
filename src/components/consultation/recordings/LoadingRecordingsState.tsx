
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

export const LoadingRecordingsState: React.FC = () => {
  return (
    <Card>
      <CardContent className="flex items-center justify-center p-6">
        <div className="text-muted-foreground">Loading consultation recordings...</div>
      </CardContent>
    </Card>
  );
};
