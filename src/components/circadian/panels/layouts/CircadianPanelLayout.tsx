import { Clock, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CircadianPanelProvider } from '../context/CircadianPanelContext';
import { CircadianPanelNavigator } from './CircadianPanelNavigator';
import { useCircadianPanels } from '../context/useCircadianPanels';
import { AIIndicatorBadge } from '@/components/ai';

// Import existing panel components
import CircadianOverview from '@/components/circadian/CircadianOverview';
import RAIScoreDisplay from '@/components/circadian/RAIScoreDisplay';
import RAIHistoryChart from '@/components/circadian/RAIHistoryChart';
import ChronotypeAssessment from '@/components/circadian/ChronotypeAssessment';
import CircadianSessionManager from '@/components/circadian/CircadianSessionManager';
import CircadianNudging from '@/components/circadian/CircadianNudging';
import LLMFineTuningTab from '@/components/circadian/LLMFineTuningTab';

function PanelContent() {
  const { 
    activePanel, 
    hasLLMAccess, 
    isLoading, 
    refreshData,
    csvData,
    raiScore,
    chronotype,
    sessions,
    nudges,
    userId
  } = useCircadianPanels();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const renderPanel = () => {
    switch (activePanel) {
      case 'overview':
        return (
          <CircadianOverview 
            csvData={csvData}
            raiScore={raiScore}
            chronotype={chronotype}
            sessions={sessions}
          />
        );
      case 'rai-score':
        return (
          <RAIScoreDisplay 
            raiScore={raiScore}
            csvData={csvData}
          />
        );
      case 'history':
        return <RAIHistoryChart userId={userId} />;
      case 'chronotype':
        return (
          <ChronotypeAssessment 
            chronotype={chronotype}
            sessions={sessions}
          />
        );
      case 'sessions':
        return <CircadianSessionManager sessions={sessions} />;
      case 'nudging':
        return (
          <CircadianNudging 
            nudges={nudges}
            raiScore={raiScore}
          />
        );
      case 'llm-finetuning':
        return hasLLMAccess ? <LLMFineTuningTab /> : null;
      default:
        return (
          <CircadianOverview 
            csvData={csvData}
            raiScore={raiScore}
            chronotype={chronotype}
            sessions={sessions}
          />
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="h-6 w-6 text-blue-600" />
            <h2 className="text-2xl font-bold flex items-center gap-2">
              Circadian Rhythm Assessment
              <AIIndicatorBadge />
            </h2>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1 ml-8">
            <Shield className="h-3 w-3 text-primary/70" />
            Estimated Circadian Metrics (AI Indicator)
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={refreshData} disabled={isLoading}>
          Refresh
        </Button>
      </div>

      {/* Panel Navigator */}
      <CircadianPanelNavigator />

      {/* Panel Content */}
      <div className="min-h-[300px]">
        {renderPanel()}
      </div>
    </div>
  );
}

export function CircadianPanelLayout() {
  return (
    <CircadianPanelProvider>
      <PanelContent />
    </CircadianPanelProvider>
  );
}

export default CircadianPanelLayout;
