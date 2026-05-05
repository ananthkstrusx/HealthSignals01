import { Database, Brain, GitBranch, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ECGPanelNavigator } from './ECGPanelNavigator';
import { useECGPanels } from '../context/useECGPanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';
import { OfflineStatusIndicator } from '@/components/biomarkers/OfflineStatusIndicator';

// Panel imports
import { RealTimeAnalysisPanel } from '../panels/RealTimeAnalysisPanel';
import { ImageAnalysisPanel } from '../panels/ImageAnalysisPanel';
import { ImageResultsPanel } from '../panels/ImageResultsPanel';
import { LiveFeedPanel } from '../panels/LiveFeedPanel';
import { LiveResultsPanel } from '../panels/LiveResultsPanel';
import { AdvancedMetricsPanel } from '../panels/AdvancedMetricsPanel';
import { BiomarkerIntegrationPanel } from '../panels/BiomarkerIntegrationPanel';
import { ECGMLTrainingPanel } from '../panels/ECGMLTrainingPanel';
import { LLMInterpretationPanel } from '../panels/LLMInterpretationPanel';
import { RealWorldValidationPanel } from '../panels/RealWorldValidationPanel';
import { ModelEvaluationPanel } from '../panels/ModelEvaluationPanel';
import { PerformanceMetricsPanel } from '../panels/PerformanceMetricsPanel';

export function ECGPanelLayout() {
  const { activePanel, isLoading, isSuperUser } = useECGPanels();

  if (isLoading) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <LoadingState message="Loading AI ECG module..." />
      </div>
    );
  }

  const renderActivePanel = () => {
    switch (activePanel) {
      case 'real-time':
        return <RealTimeAnalysisPanel />;
      case 'image-analysis':
        return <ImageAnalysisPanel />;
      case 'image-results':
        return <ImageResultsPanel />;
      case 'live-feed':
        return <LiveFeedPanel />;
      case 'live-results':
        return <LiveResultsPanel />;
      case 'advanced-metrics':
        return <AdvancedMetricsPanel />;
      case 'biomarker-integration':
        return isSuperUser ? <BiomarkerIntegrationPanel /> : <RealTimeAnalysisPanel />;
      case 'ml-training':
        return isSuperUser ? <ECGMLTrainingPanel /> : <RealTimeAnalysisPanel />;
      case 'llm-interpretation':
        return isSuperUser ? <LLMInterpretationPanel /> : <RealTimeAnalysisPanel />;
      case 'real-world-validation':
        return isSuperUser ? <RealWorldValidationPanel /> : <RealTimeAnalysisPanel />;
      case 'model-evaluation':
        return isSuperUser ? <ModelEvaluationPanel /> : <RealTimeAnalysisPanel />;
      case 'performance-metrics':
        return isSuperUser ? <PerformanceMetricsPanel /> : <RealTimeAnalysisPanel />;
      default:
        return <RealTimeAnalysisPanel />;
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Header */}
      <Card className="border-primary/20">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-xl sm:text-2xl">AI ECG Analysis</CardTitle>
              <CardDescription className="mt-1 text-sm">
                Advanced ECG analysis with real-time processing, AI-powered interpretation, and comprehensive cardiac health insights.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <OfflineStatusIndicator compact className="text-xs sm:text-sm" />
              <Badge variant="outline" className="flex items-center gap-1">
                <Database className="h-3 w-3" />
                Real Data
              </Badge>
              <Badge variant="default" className="flex items-center gap-1">
                <Brain className="h-3 w-3" />
                AI-Enhanced
              </Badge>
              <Badge variant="secondary" className="flex items-center gap-1">
                <GitBranch className="h-3 w-3" />
                Multi-Modal
              </Badge>
              {isSuperUser && (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Super User
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <ECGPanelNavigator />
        </CardContent>
      </Card>

      {/* Active Panel Content */}
      <div className="min-h-[400px]">
        {renderActivePanel()}
      </div>
    </div>
  );
}
