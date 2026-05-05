import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useBiomarkerPanels } from '../context/useBiomarkerPanels';
import type { BiomarkerPanel } from '../types/BiomarkerState';
import { cn } from '@/lib/utils';
import { 
  LayoutGrid, 
  Scan, 
  History, 
  BarChart3, 
  BookOpen, 
  Brain, 
  Target, 
  Layers, 
  Gauge,
  Activity,
  Clock,
  Heart,
  Sparkles,
  Bell,
  Network,
  Shield,
  Cpu,
  Bot,
  Signal,
  LucideIcon
} from 'lucide-react';

interface PanelConfig {
  id: BiomarkerPanel;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

// Capture & Analysis Group
const captureGroup: PanelConfig[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'single-scan', label: 'Live Scan', icon: Scan },
  { id: 'multi-scan', label: 'History', icon: History },
];

// Health Assessment Group
const healthAssessmentGroup: PanelConfig[] = [
  { id: 'hrv', label: 'HRV Analysis', icon: Heart },
  { id: 'circadian', label: 'Circadian', icon: Clock },
  { id: 'health-alerts', label: 'Alerts', icon: Bell },
  { id: 'goals-tracker', label: 'Goals', icon: Target },
];

// Insights & Research Group
const insightsGroup: PanelConfig[] = [
  { id: 'ai-interpretation', label: 'AI Insights', icon: Sparkles },
  { id: 'research', label: 'Research', icon: BookOpen },
];

// Validation & Quality Group (Super User)
const validationGroup: PanelConfig[] = [
  { id: 'bland-altman', label: 'Bland-Altman', icon: BarChart3, badge: 'Admin' },
  { id: 'sqi', label: 'VF-SQI', icon: Signal, badge: 'Admin' },
  { id: 'accuracy', label: '95% Accuracy', icon: Gauge, badge: 'Admin' },
  { id: 'fda-validation', label: 'FDA Validation', icon: Shield, badge: 'Admin' },
];

// ML & Training Group (Super User)
const mlGroup: PanelConfig[] = [
  { id: 'layered-correction', label: 'Corrections', icon: Layers, badge: 'Admin' },
  { id: 'hrv-ml', label: 'HRV ML', icon: Activity, badge: 'Admin' },
  { id: 'comprehensive-ml', label: 'ML Orchestration', icon: Network, badge: 'Admin' },
  { id: 'ml-training', label: 'ML Training', icon: Brain, badge: 'Admin' },
  { id: 'rai-finetuning', label: 'RAI Fine-tune', icon: Target, badge: 'Admin' },
  { id: 'llm-interpretation', label: 'LLM Config', icon: Bot, badge: 'Admin' },
];

export function BiomarkerPanelNavigator() {
  const { activePanel, setActivePanel, isSuperUser } = useBiomarkerPanels();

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
        <span className="hidden sm:inline">{panel.label}</span>
        <span className="sm:hidden">{panel.label.split(' ')[0]}</span>
        {panel.badge && (
          <Badge variant="secondary" className="ml-1 text-xs">
            {panel.badge}
          </Badge>
        )}
      </Button>
    );
  };

  const renderGroup = (title: string, panels: PanelConfig[], icon?: LucideIcon, colorClass?: string) => {
    const IconComponent = icon;
    return (
      <div className="space-y-2">
        <div className={cn(
          "flex items-center gap-2 text-xs font-medium uppercase tracking-wide",
          colorClass || "text-muted-foreground"
        )}>
          {IconComponent && <IconComponent className="h-3 w-3" />}
          {title}
        </div>
        <div className="flex flex-wrap gap-2">
          {panels.map(renderButton)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Capture & Analysis */}
      {renderGroup('Capture & Analysis', captureGroup, Scan, 'text-blue-600')}
      
      {/* Health Assessment */}
      {renderGroup('Health Assessment', healthAssessmentGroup, Heart, 'text-red-600')}
      
      {/* Insights & Research */}
      {renderGroup('Insights & Research', insightsGroup, Sparkles, 'text-purple-600')}

      {/* Super User Panels */}
      {isSuperUser && (
        <div className="pt-3 border-t border-border space-y-4">
          {/* Validation & Quality */}
          {renderGroup('Validation & Quality', validationGroup, Shield, 'text-green-600')}
          
          {/* ML & Training */}
          {renderGroup('ML & Training', mlGroup, Brain, 'text-indigo-600')}
        </div>
      )}
    </div>
  );
}
