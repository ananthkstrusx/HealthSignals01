
import React from 'react';
import { StreamPersistentScanInterface } from './StreamPersistentScanInterface';

export type ScanMode = 'calibrated' | 'uncalibrated';

interface SimpleScanInterfaceProps {
  userId?: string;
  onScanComplete?: (results: any) => void;
  onODSignalsUpdate?: (signals: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  }) => void;
  onVideoRefUpdate?: (ref: React.RefObject<HTMLVideoElement>) => void;
  onSaveToParticipant?: (biomarkerReadingId: string, metadata: {
    signal_quality_score?: number;
    lighting_score?: number;
    motion_stability_score?: number;
    device_id?: string;
  }) => Promise<void>;
  loggedInUserId?: string;
  hideCalibration?: boolean;
  scanMode?: ScanMode;
  isAcuVitalOne?: boolean; // Use AcuVital One pipeline
}

export const SimpleScanInterface: React.FC<SimpleScanInterfaceProps> = ({ 
  userId, 
  onScanComplete,
  onODSignalsUpdate,
  onVideoRefUpdate,
  onSaveToParticipant,
  loggedInUserId,
  hideCalibration,
  scanMode = 'calibrated',
  isAcuVitalOne = false
}) => {
  // Forward scanMode and isAcuVitalOne to StreamPersistentScanInterface
  return (
    <StreamPersistentScanInterface 
      userId={userId}
      onScanComplete={(results) => {
        // Attach scan mode to results for downstream processing
        if (onScanComplete) {
          onScanComplete({
            ...results,
            scanMode,
          });
        }
      }}
      onODSignalsUpdate={onODSignalsUpdate}
      onVideoRefUpdate={onVideoRefUpdate}
      onSaveToParticipant={onSaveToParticipant}
      loggedInUserId={loggedInUserId}
      hideCalibration={hideCalibration}
      isAcuVitalOne={isAcuVitalOne}
    />
  );
};
