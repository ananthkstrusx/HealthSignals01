
import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Info } from 'lucide-react';

interface RecordingAlertProps {
  show: boolean;
}

export const RecordingAlert: React.FC<RecordingAlertProps> = ({ show }) => {
  if (!show) return null;

  return (
    <Alert className="border-orange-200 bg-orange-50">
      <AlertTriangle className="h-4 w-4 text-orange-600" />
      <AlertDescription className="text-orange-800">
        <strong>Recording Notice:</strong> This consultation will be automatically recorded for medical documentation purposes. 
        The recording will be securely stored and accessible to authorized healthcare providers only.
      </AlertDescription>
    </Alert>
  );
};
