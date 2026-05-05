import { Database, Brain } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { MultiScanPanelNavigator } from './MultiScanPanelNavigator';
import { useMultiScanPanels } from '../context/useMultiScanPanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';

// Panel imports
import { OnboardingPanel } from '../panels/OnboardingPanel';
import { SpectraSenseScanPanel } from '../panels/SpectraSenseScanPanel';
import { ManagementPanel } from '../panels/ManagementPanel';
import { ResultsPanel } from '../panels/ResultsPanel';
import { CloudSyncPanel } from '../panels/CloudSyncPanel';
import { VFSQIPanel } from '../panels/VFSQIPanel';

export function MultiScanPanelLayout() {
  const { activePanel, isLoading, isSuperUser } = useMultiScanPanels();

  if (isLoading) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <LoadingState message="Loading Multi-Scan module..." />
      </div>
    );
  }

  const renderActivePanel = () => {
    switch (activePanel) {
      case 'onboarding':
        return <OnboardingPanel />;
      case 'scan':
        return <SpectraSenseScanPanel />;
      case 'management':
        return <ManagementPanel />;
      case 'results':
        return <ResultsPanel />;
      case 'cloud-sync':
        return isSuperUser ? <CloudSyncPanel /> : <OnboardingPanel />;
      case 'vfsqi':
        return isSuperUser ? <VFSQIPanel /> : <OnboardingPanel />;
      default:
        return <OnboardingPanel />;
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Header */}
      <Card className="border-primary/20">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
            <CardTitle className="text-xl sm:text-2xl">AcuVital One (Multiple Scans)</CardTitle>
              <CardDescription className="mt-1 text-sm">
                Multi-participant biomarker scanning system using AcuVital One rPPG technology. Designed for clinical studies, research protocols, and batch screening workflows.
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="flex items-center gap-1">
                <Database className="h-3 w-3" />
                Multi-Participant
              </Badge>
              <Badge variant="default" className="flex items-center gap-1">
                <Brain className="h-3 w-3" />
                AI-Enhanced
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <MultiScanPanelNavigator />
        </CardContent>
      </Card>

      {/* Active Panel Content */}
      <div className="min-h-[400px]">
        {renderActivePanel()}
      </div>
    </div>
  );
}
