import { Activity, Sun, TrendingUp, Moon, Clock, Brain, LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useCircadianPanels } from '../context/useCircadianPanels';
import type { CircadianPanel } from '../types/CircadianState';

interface PanelConfig {
  id: CircadianPanel;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

// Assessment Group
const assessmentGroup: PanelConfig[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'rai-score', label: 'RAI Score', icon: Sun },
  { id: 'history', label: 'History', icon: TrendingUp },
];

// Analysis Group
const analysisGroup: PanelConfig[] = [
  { id: 'chronotype', label: 'Chronotype', icon: Moon },
  { id: 'sessions', label: 'Sessions', icon: Clock },
  { id: 'nudging', label: 'Nudging', icon: Activity },
];

// ML Group (Super User only)
const mlGroup: PanelConfig[] = [
  { id: 'llm-finetuning', label: 'LLM Interpretation', icon: Brain, badge: 'Admin' },
];

export function CircadianPanelNavigator() {
  const { activePanel, setActivePanel, hasLLMAccess } = useCircadianPanels();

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
      {/* Assessment */}
      {renderGroup('Assessment', assessmentGroup, Activity, 'text-blue-600')}
      
      {/* Analysis */}
      {renderGroup('Analysis', analysisGroup, Moon, 'text-purple-600')}

      {/* ML (Super User only) */}
      {hasLLMAccess && (
        <div className="pt-3 border-t border-border">
          {renderGroup('ML & Training', mlGroup, Brain, 'text-indigo-600')}
        </div>
      )}
    </div>
  );
}
