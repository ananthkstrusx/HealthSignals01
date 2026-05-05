import { Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';

export function CalibrationPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Forecura Vytalynx Calibration"
        subtitle="Calibration is now managed through the AcuVital One pipeline. Use the Super User Controls to access calibration sync."
        icon={Activity}
        gradient="orange"
      />
      <Card>
        <CardHeader>
          <CardTitle>Calibration</CardTitle>
          <CardDescription>
            Calibration parameters are now managed through the unified AcuVital anchor system.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Access calibration settings through the Super User Controls → Calibration Sync tile.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
