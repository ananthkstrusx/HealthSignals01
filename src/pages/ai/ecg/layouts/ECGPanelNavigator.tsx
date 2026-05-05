import { 
  Activity, 
  FileText, 
  Eye, 
  TrendingUp, 
  History, 
  BarChart3, 
  Heart, 
  Brain, 
  Settings, 
  GitBranch, 
  Zap, 
  Target, 
  LucideIcon,
  Scan,
  Stethoscope,
  Cpu
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useECGPanels } from '../context/useECGPanels';
import type { ECGPanel } from '../types/ECGState';

interface PanelConfig {
  id: ECGPanel;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

interface PanelGroup {
  title: string;
  icon: LucideIcon;
  panels: PanelConfig[];
  requiresSuperUser?: boolean;
}

const panelGroups: PanelGroup[] = [
  {
    title: 'Capture & Analysis',
    icon: Scan,
    panels: [
      { id: 'real-time', label: 'Real-time', icon: Activity },
      { id: 'image-analysis', label: 'Image Analysis', icon: FileText },
      { id: 'image-results', label: 'Image Results', icon: Eye },
    ]
  },
  {
    title: 'Live Monitoring',
    icon: TrendingUp,
    panels: [
      { id: 'live-feed', label: 'Live Feed', icon: TrendingUp },
      { id: 'live-results', label: 'Live Results', icon: History },
      { id: 'advanced-metrics', label: 'Advanced Metrics', icon: BarChart3 },
    ]
  },
  {
    title: 'Clinical Integration',
    icon: Stethoscope,
    panels: [
      { id: 'biomarker-integration', label: 'Biomarker Integration', icon: Heart, badge: 'Restricted' },
    ],
    requiresSuperUser: true
  },
  {
    title: 'ML & Training',
    icon: Brain,
    panels: [
      { id: 'ml-training', label: 'ML Training', icon: Brain, badge: 'Restricted' },
      { id: 'llm-interpretation', label: 'LLM Interpretation', icon: Settings, badge: 'Restricted' },
    ],
    requiresSuperUser: true
  },
  {
    title: 'Validation & Performance',
    icon: Cpu,
    panels: [
      { id: 'real-world-validation', label: 'Validation', icon: GitBranch, badge: 'Restricted' },
      { id: 'model-evaluation', label: 'Model Eval', icon: Zap, badge: 'Restricted' },
      { id: 'performance-metrics', label: 'Performance', icon: Target, badge: 'Restricted' },
    ],
    requiresSuperUser: true
  },
];

export function ECGPanelNavigator() {
  const { activePanel, setActivePanel, isSuperUser } = useECGPanels();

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

  const renderGroup = (group: PanelGroup, index: number) => {
    if (group.requiresSuperUser && !isSuperUser) {
      return null;
    }

    const GroupIcon = group.icon;

    return (
      <div 
        key={group.title} 
        className={cn(
          "space-y-2",
          index > 0 && !group.requiresSuperUser && "pt-3 border-t border-border",
          group.requiresSuperUser && "pt-3 border-t border-destructive/30"
        )}
      >
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
          <GroupIcon className="h-3.5 w-3.5" />
          {group.title}
        </div>
        <div className="flex flex-wrap gap-2">
          {group.panels.map(renderButton)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {panelGroups.map((group, index) => renderGroup(group, index))}
    </div>
  );
}
