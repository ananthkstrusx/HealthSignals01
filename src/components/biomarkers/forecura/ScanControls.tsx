
import React from 'react';
import { Button } from '@/components/ui/button';
import { Play, Square, RotateCcw, Save } from 'lucide-react';

interface ScanControlsProps {
  isScanning: boolean;
  isCameraActive: boolean;
  scanData: any;
  onStartScan: () => void;
  onStopScan: () => void;
  onRetake: () => void;
  onSave: () => void;
}

export const ScanControls: React.FC<ScanControlsProps> = ({
  isScanning,
  isCameraActive,
  scanData,
  onStartScan,
  onStopScan,
  onRetake,
  onSave
}) => {
  return (
    <div className="flex justify-center gap-4 mt-6">
      {!isScanning && !scanData && (
        <Button
          onClick={onStartScan}
          className="bg-green-600 hover:bg-green-700 text-white px-6 py-2"
          disabled={false}
        >
          <Play className="w-4 h-4 mr-2" />
          Start Enhanced 60s Scan
        </Button>
      )}
      
      {isScanning && (
        <Button
          onClick={onStopScan}
          className="bg-red-600 hover:bg-red-700 text-white px-6 py-2"
        >
          <Square className="w-4 h-4 mr-2" />
          Stop Scan
        </Button>
      )}
      
      {scanData && (
        <>
          <Button
            onClick={onRetake}
            variant="outline"
            className="px-6 py-2"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Retake Enhanced Scan
          </Button>
          
          <Button
            onClick={onSave}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2"
          >
            <Save className="w-4 h-4 mr-2" />
            Save ML Results
          </Button>
        </>
      )}
    </div>
  );
};
