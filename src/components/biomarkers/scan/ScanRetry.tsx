
import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';

interface ScanRetryProps {
  confidenceScore: number;
  scanAttempts: number;
  maxRetries: number;
  onRetry: () => void;
  onCancel: () => void;
}

export const ScanRetry: React.FC<ScanRetryProps> = ({
  confidenceScore,
  scanAttempts,
  maxRetries,
  onRetry,
  onCancel
}) => {
  return (
    <div className="text-center p-6">
      <div className="rounded-full bg-yellow-100 p-3 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
        <AlertCircle className="h-8 w-8 text-yellow-600" />
      </div>
      <h2 className="text-2xl font-bold mb-2">Low Confidence Score</h2>
      <p className="mb-4 text-muted-foreground">
        Your scan confidence score is {confidenceScore}%, which is below our threshold for accurate results.
        We recommend retrying the scan for better accuracy.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button variant="default" onClick={onRetry}>
          Retry Scan ({scanAttempts + 1} of {maxRetries})
        </Button>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Tips: Ensure good lighting, position your entire face in the frame, and remain still during the scan.
      </p>
    </div>
  );
};
