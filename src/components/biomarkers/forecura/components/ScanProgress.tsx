
import React from 'react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle } from 'lucide-react';

interface ScanProgressProps {
  progress: number;
  timeRemaining: number;
  faceDetected: boolean;
  isLightingOptimal: boolean;
}

export const ScanProgress: React.FC<ScanProgressProps> = ({
  progress,
  timeRemaining,
  faceDetected,
  isLightingOptimal
}) => {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium">Scan Progress</span>
        <span className="text-sm text-gray-600">{timeRemaining}s remaining</span>
      </div>
      
      <Progress value={progress} className="w-full" />
      
      <div className="flex justify-center space-x-4">
        <Badge variant={faceDetected ? "default" : "secondary"} className={faceDetected ? "bg-green-600" : "bg-gray-400"}>
          {faceDetected ? <CheckCircle className="w-3 h-3 mr-1" /> : <AlertCircle className="w-3 h-3 mr-1" />}
          {faceDetected ? "Face Detected" : "No Face"}
        </Badge>
        
        <Badge variant={isLightingOptimal ? "default" : "secondary"} className={isLightingOptimal ? "bg-blue-600" : "bg-gray-400"}>
          {isLightingOptimal ? <CheckCircle className="w-3 h-3 mr-1" /> : <AlertCircle className="w-3 h-3 mr-1" />}
          {isLightingOptimal ? "Good Lighting" : "Poor Lighting"}
        </Badge>
      </div>
    </div>
  );
};
