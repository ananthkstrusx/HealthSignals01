
import React from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Camera, Play, Square, AlertTriangle } from 'lucide-react';

interface ScanControlsProps {
  isScanning: boolean;
  streamActive: boolean;
  cameraError: string | null;
  onInitializeCamera: () => void;
  onStartScan: () => void;
  onStopScan: () => void;
  scanDuration: number;
}

export const ScanControls: React.FC<ScanControlsProps> = ({
  isScanning,
  streamActive,
  cameraError,
  onInitializeCamera,
  onStartScan,
  onStopScan,
  scanDuration
}) => {
  return (
    <div className="space-y-4">
      {cameraError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{cameraError}</AlertDescription>
        </Alert>
      )}

      <div className="flex justify-center space-x-4">
        {!streamActive ? (
          <Button onClick={onInitializeCamera} className="bg-blue-600 hover:bg-blue-700">
            <Camera className="w-4 h-4 mr-2" />
            Initialize Camera
          </Button>
        ) : (
          <>
            {!isScanning ? (
              <Button onClick={onStartScan} className="bg-green-600 hover:bg-green-700">
                <Play className="w-4 h-4 mr-2" />
                Start {scanDuration}s Scan
              </Button>
            ) : (
              <Button onClick={onStopScan} variant="destructive">
                <Square className="w-4 h-4 mr-2" />
                Stop Scan
              </Button>
            )}
          </>
        )}
      </div>

      {streamActive && !isScanning && (
        <div className="text-center text-sm text-gray-600">
          Camera ready - Position your face in the frame and click "Start Scan"
        </div>
      )}
    </div>
  );
};
