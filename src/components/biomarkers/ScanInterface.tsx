
import React, { memo } from 'react';
import { CleanScanInterface } from './scan/CleanScanInterface';

interface ScanInterfaceProps {
  userId?: string;
  onScanComplete?: (results: any) => void;
}

export const ScanInterface: React.FC<ScanInterfaceProps> = memo(({ userId, onScanComplete }) => {
  return (
    <CleanScanInterface 
      userId={userId} 
      onScanComplete={onScanComplete}
    />
  );
});

ScanInterface.displayName = 'ScanInterface';
