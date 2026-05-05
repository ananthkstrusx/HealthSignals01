import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings, BarChart3, Target, TrendingUp, Zap, Brain } from 'lucide-react';
import { cn } from '@/lib/utils';
import DynamicWeightAdjuster from './DynamicWeightAdjuster';
import AdaptiveCalibrationModal from './AdaptiveCalibrationModal';
import ChronotypeFineTune from './ChronotypeFineTune';
import HistoricalRAIReview from './HistoricalRAIReview';
import SimulationSandbox from './SimulationSandbox';
import ContinuousLearningMode from './ContinuousLearningMode';

type RAIPanel = 'weights' | 'calibration' | 'chronotype' | 'history' | 'simulation' | 'learning';

interface PanelConfig {
  id: RAIPanel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface PanelGroup {
  title: string;
  panels: PanelConfig[];
}

const panelGroups: PanelGroup[] = [
  {
    title: 'Configuration',
    panels: [
      { id: 'weights', label: 'Weights', icon: Settings },
      { id: 'calibration', label: 'Calibration', icon: Target },
    ]
  },
  {
    title: 'Analysis',
    panels: [
      { id: 'chronotype', label: 'Chronotype', icon: Zap },
      { id: 'history', label: 'History', icon: BarChart3 },
    ]
  },
  {
    title: 'Advanced',
    panels: [
      { id: 'simulation', label: 'Simulator', icon: TrendingUp },
      { id: 'learning', label: 'Learning', icon: Brain },
    ]
  },
];

const RAIFineTuningPanel: React.FC = () => {
  const [activePanel, setActivePanel] = useState<RAIPanel>('weights');

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;

    return (
      <Button
        key={panel.id}
        variant={isActive ? "default" : "outline"}
        size="sm"
        onClick={() => setActivePanel(panel.id)}
        className={cn(
          "flex items-center gap-2 whitespace-nowrap",
          isActive && "bg-primary text-primary-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
        <span>{panel.label}</span>
      </Button>
    );
  };

  const renderPanelGroup = (group: PanelGroup, index: number) => (
    <div 
      key={group.title} 
      className={cn(
        "space-y-2",
        index > 0 && "pt-3 border-t border-border"
      )}
    >
      <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        {group.title}
      </div>
      <div className="flex flex-wrap gap-2">
        {group.panels.map(renderButton)}
      </div>
    </div>
  );

  const renderPanel = () => {
    switch (activePanel) {
      case 'weights':
        return <DynamicWeightAdjuster />;
      case 'calibration':
        return <AdaptiveCalibrationModal />;
      case 'chronotype':
        return <ChronotypeFineTune />;
      case 'history':
        return <HistoricalRAIReview />;
      case 'simulation':
        return <SimulationSandbox />;
      case 'learning':
        return <ContinuousLearningMode />;
      default:
        return <DynamicWeightAdjuster />;
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-3">
            <Brain className="h-6 w-6 text-primary" />
            RAI Fine-Tuning Controls
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Advanced Readiness Assessment Index calibration with dynamic weighting, adaptive learning, and personalized optimization
          </p>
        </CardHeader>
      </Card>

      {/* Panel Navigation */}
      <div className="space-y-3">
        {panelGroups.map((group, index) => renderPanelGroup(group, index))}
      </div>

      {/* Active Panel Content */}
      <div className="mt-6">
        {renderPanel()}
      </div>
    </div>
  );
};

export default RAIFineTuningPanel;
