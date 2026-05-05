import { Video } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { SimpleScanInterface } from '@/components/biomarkers/scan/SimpleScanInterface';
import { useSeniorCarePanels } from '../context/useSeniorCarePanels';

export function ScanPanel() {
  const { userId } = useSeniorCarePanels();
  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5 text-primary" />
            AcuVital One Scan
          </CardTitle>
          <CardDescription>Capture vital signs and biomarkers using facial video analysis</CardDescription>
        </CardHeader>
      </Card>
      <SimpleScanInterface userId={userId} isAcuVitalOne={true} />
    </div>
  );
}
