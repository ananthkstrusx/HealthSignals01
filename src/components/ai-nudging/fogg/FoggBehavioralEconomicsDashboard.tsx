
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Brain, Target, Zap, TrendingUp, LucideIcon } from 'lucide-react';
import FoggModelOverview from './FoggModelOverview';
import BehavioralNudgeCreator from '../BehavioralNudgeCreator';
import BehavioralRewardCreator from '../BehavioralRewardCreator';
import BehavioralAnalytics from '../BehavioralAnalytics';

type FoggPanel = 'overview' | 'nudges' | 'rewards' | 'analytics';

interface PanelConfig {
  id: FoggPanel;
  label: string;
  icon: LucideIcon;
}

const panels: PanelConfig[] = [
  { id: 'overview', label: 'Model Overview', icon: Brain },
  { id: 'nudges', label: 'Create Nudges', icon: Target },
  { id: 'rewards', label: 'Design Rewards', icon: Zap },
  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
];

const FoggBehavioralEconomicsDashboard: React.FC = () => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [activePanel, setActivePanel] = useState<FoggPanel>('overview');

  const handleNudgeCreated = () => setRefreshTrigger(prev => prev + 1);
  const handleRewardCreated = () => setRefreshTrigger(prev => prev + 1);

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;
    return (
      <Button
        key={panel.id}
        variant={isActive ? "default" : "outline"}
        size="sm"
        onClick={() => setActivePanel(panel.id)}
        className={cn("flex items-center gap-2 whitespace-nowrap", isActive && "bg-primary text-primary-foreground")}
      >
        <Icon className="h-4 w-4" />
        <span>{panel.label}</span>
      </Button>
    );
  };

  const renderPanel = () => {
    switch (activePanel) {
      case 'overview': return <FoggModelOverview />;
      case 'nudges': return <BehavioralNudgeCreator onNudgeCreated={handleNudgeCreated} />;
      case 'rewards': return <BehavioralRewardCreator onRewardCreated={handleRewardCreated} />;
      case 'analytics': return <BehavioralAnalytics key={refreshTrigger} />;
      default: return <FoggModelOverview />;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Brain className="h-6 w-6 text-purple-600" />Fogg Behavioral Economics Model</CardTitle>
          <CardDescription>Apply behavioral science principles using the Fogg Behavior Model (B = M × A × T) to create effective nudges and rewards that drive meaningful behavior change.</CardDescription>
        </CardHeader>
      </Card>

      {/* Panel Navigator */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-purple-600 uppercase tracking-wide"><Brain className="h-3 w-3" />Fogg Model</div>
        <div className="flex flex-wrap gap-2">{panels.map(renderButton)}</div>
      </div>

      {/* Panel Content */}
      <div className="min-h-[300px]">{renderPanel()}</div>
    </div>
  );
};

export default FoggBehavioralEconomicsDashboard;
