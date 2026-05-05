import React from 'react';
import { SimpleScanInterface } from '@/components/biomarkers/scan/SimpleScanInterface';
import { useAuth } from '@/contexts/AuthContext';

export function SeniorHealthHub() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <SimpleScanInterface 
        userId={user?.id}
        isAcuVitalOne={true}
        onScanComplete={(results) => {
          console.log('✅ AcuVital One scan complete:', results);
        }}
      />
    </div>
  );
}
