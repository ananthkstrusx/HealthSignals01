import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Video } from 'lucide-react';
import { SimpleScanInterface } from '@/components/biomarkers/scan/SimpleScanInterface';
import { useSeniorCarePanels } from '../context/useSeniorCarePanels';

export function SeniorCareAlwaysVisibleScan() {
  const { userId, handlePipelineAutoStart } = useSeniorCarePanels();

  return (
    <Card className="border-2 border-primary/20 bg-gradient-to-br from-background to-muted/30">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Video className="h-5 w-5 text-primary" />
          SpectraSense Scan Interface
        </CardTitle>
      </CardHeader>
      <CardContent>
        <SimpleScanInterface 
          userId={userId}
          isAcuVitalOne={true}
          onScanComplete={(results) => {
            console.log('✅ AcuVital One scan complete from SeniorCare:', results);
            if (handlePipelineAutoStart) handlePipelineAutoStart();
          }}
        />
      </CardContent>
    </Card>
  );
}
