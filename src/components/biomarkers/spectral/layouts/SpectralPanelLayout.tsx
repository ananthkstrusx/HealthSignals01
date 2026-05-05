import { Activity } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { SpectralProvider } from '../context/SpectralContext';
import { SpectralPanelNavigator } from './SpectralPanelNavigator';
import { useSpectralPanels } from '../context/useSpectralPanels';
import { SpectralScanPanel } from '../panels/SpectralScanPanel';
import PastDataPanel from '@/components/biomarkers/PastDataPanel';
import VisualizationPanel from '@/components/biomarkers/VisualizationPanel';
import MLTrainingTab from '@/components/biomarkers/MLTrainingTab';

function PanelContent() {
  const { activePanel, hasMLAccess } = useSpectralPanels();

  const renderPanel = () => {
    switch (activePanel) {
      case 'spectral-scan':
        return <SpectralScanPanel />;
      case 'past-data':
        return (
          <div className="transform-gpu">
            <PastDataPanel />
          </div>
        );
      case 'visualization':
        return (
          <div className="transform-gpu">
            <VisualizationPanel />
          </div>
        );
      case 'ml-training':
        return hasMLAccess ? (
          <div className="transform-gpu">
            <MLTrainingTab />
          </div>
        ) : null;
      default:
        return <SpectralScanPanel />;
    }
  };

  return (
    <div className="space-y-6 transform-gpu">
      {/* Header */}
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-purple-600" />
            <div>
              <h3 className="font-semibold text-purple-900">Real-Time AI Biomarker Analysis Platform</h3>
              <p className="text-sm text-purple-700">
                60-second spectral scanning with enhanced OD signal processing, DiffPhys reconstruction, ML Training for global population
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Panel Navigator */}
      <SpectralPanelNavigator />

      {/* Panel Content */}
      <div className="min-h-[400px]">
        {renderPanel()}
      </div>
    </div>
  );
}

export function SpectralPanelLayout() {
  return (
    <SpectralProvider>
      <PanelContent />
    </SpectralProvider>
  );
}

export default SpectralPanelLayout;
