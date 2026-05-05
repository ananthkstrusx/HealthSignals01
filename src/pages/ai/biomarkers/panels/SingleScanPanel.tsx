import { Scan, Camera } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { PanelTitle } from '../components/PanelTitle';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import SpectralAnalysisPanel from '@/components/biomarkers/SpectralAnalysisPanel';
import { useBiomarkerPanels } from '../context/useBiomarkerPanels';

export function SingleScanPanel() {
  const { latestReading, addReading, refetchData } = useBiomarkerPanels();

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Live Biomarker Scan"
        subtitle="Position your face in the camera frame for a 60-second spectral analysis. Ensure good lighting and remain still during the scan."
        icon={Scan}
        gradient="purple"
      />

      <Card>
        <CardContent className="p-0">
          <SpectralAnalysisPanel />
        </CardContent>
      </Card>

      <Card className="bg-muted/30">
        <CardContent className="p-4">
          <PanelTitle 
            title="Scan Guidelines" 
            icon={Camera}
            description="For best results, follow these guidelines"
          />
          <ul className="text-sm text-muted-foreground space-y-2 mt-4">
            <li>• Ensure bright, even lighting on your face</li>
            <li>• Remove glasses and face coverings</li>
            <li>• Position your face 30-50 cm from the camera</li>
            <li>• Remain still throughout the 60-second scan</li>
            <li>• Avoid direct sunlight or backlighting</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
