import { Activity, Database, Brain } from 'lucide-react';
import { BiomarkerProvider } from '../context/BiomarkerContext';
import { BiomarkerPanelNavigator } from './BiomarkerPanelNavigator';
import { useBiomarkerPanels } from '../context/useBiomarkerPanels';
import { BiomarkerOverviewPanel } from '../panels/BiomarkerOverviewPanel';
import { SingleScanPanel } from '../panels/SingleScanPanel';
import { MultiScanPanel } from '../panels/MultiScanPanel';
import { BlandAltmanPanel } from '../panels/BlandAltmanPanel';
import { ResearchPanel } from '../panels/ResearchPanel';
import { MLTrainingPanel } from '../panels/MLTrainingPanel';
import { AccuracyPanel } from '../panels/AccuracyPanel';
import { LayeredCorrectionPanel } from '../panels/LayeredCorrectionPanel';
import { SQIPanel } from '../panels/SQIPanel';
import { HRVMLPanel } from '../panels/HRVMLPanel';
import { CircadianPanel } from '../panels/CircadianPanel';
import { HRVPanel } from '../panels/HRVPanel';
import { AIInterpretationPanel } from '../panels/AIInterpretationPanel';
import { HealthAlertsPanel } from '../panels/HealthAlertsPanel';
import { GoalsTrackerPanel } from '../panels/GoalsTrackerPanel';
import { ComprehensiveMLPanel } from '../panels/ComprehensiveMLPanel';
import { FDAValidationPanel } from '../panels/FDAValidationPanel';
import { RAIFinetuningPanel } from '../panels/RAIFinetuningPanel';
import { LLMInterpretationPanel } from '../panels/LLMInterpretationPanel';
import { Badge } from '@/components/ui/badge';
import { OfflineStatusIndicator } from '@/components/biomarkers/OfflineStatusIndicator';

function PanelContent() {
  const { activePanel, isSuperUser } = useBiomarkerPanels();

  const renderPanel = () => {
    switch (activePanel) {
      case 'overview':
        return <BiomarkerOverviewPanel />;
      case 'single-scan':
        return <SingleScanPanel />;
      case 'multi-scan':
        return <MultiScanPanel />;
      case 'research':
        return <ResearchPanel />;
      case 'circadian':
        return <CircadianPanel />;
      case 'hrv':
        return <HRVPanel />;
      case 'ai-interpretation':
        return <AIInterpretationPanel />;
      case 'health-alerts':
        return <HealthAlertsPanel />;
      case 'goals-tracker':
        return <GoalsTrackerPanel />;
      case 'bland-altman':
        return isSuperUser ? <BlandAltmanPanel /> : null;
      case 'layered-correction':
        return isSuperUser ? <LayeredCorrectionPanel /> : null;
      case 'sqi':
        return isSuperUser ? <SQIPanel /> : null;
      case 'hrv-ml':
        return isSuperUser ? <HRVMLPanel /> : null;
      case 'comprehensive-ml':
        return isSuperUser ? <ComprehensiveMLPanel /> : null;
      case 'accuracy':
        return isSuperUser ? <AccuracyPanel /> : null;
      case 'fda-validation':
        return isSuperUser ? <FDAValidationPanel /> : null;
      case 'ml-training':
        return isSuperUser ? <MLTrainingPanel /> : null;
      case 'rai-finetuning':
        return isSuperUser ? <RAIFinetuningPanel /> : null;
      case 'llm-interpretation':
        return isSuperUser ? <LLMInterpretationPanel /> : null;
      default:
        return <BiomarkerOverviewPanel />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-primary/10">
              <Activity className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold">AI Biomarkers & Vitals</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Forecura Proprietary Platform - Advanced AI and SpectraSense biomarker analysis
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="gap-1">
            <Database className="h-3 w-3" />
            Real Data
          </Badge>
          <Badge variant="default" className="gap-1">
            <Brain className="h-3 w-3" />
            AI-Enhanced
          </Badge>
          <OfflineStatusIndicator compact className="text-xs" />
        </div>
      </div>

      {/* Navigator */}
      <BiomarkerPanelNavigator />
      
      {/* Panel Content */}
      {renderPanel()}
    </div>
  );
}

export function BiomarkerPanelLayout() {
  return (
    <BiomarkerProvider>
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        <PanelContent />
      </div>
    </BiomarkerProvider>
  );
}
