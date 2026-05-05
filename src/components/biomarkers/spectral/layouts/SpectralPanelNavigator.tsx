import { Activity, Database, BarChart3, Brain, LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useSpectralPanels } from '../context/useSpectralPanels';
import type { SpectralPanel } from '../types/SpectralState';

interface PanelConfig {
  id: SpectralPanel;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

// Capture Group
const captureGroup: PanelConfig[] = [
  { id: 'spectral-scan', label: '60s Spectral Scan', icon: Activity },
  { id: 'past-data', label: 'Past Data', icon: Database },
];

// Analysis Group
const analysisGroup: PanelConfig[] = [
  { id: 'visualization', label: 'Visualization', icon: BarChart3 },
];

// ML Group (Super User only)
const mlGroup: PanelConfig[] = [
  { id: 'ml-training', label: 'ML Training', icon: Brain, badge: 'Admin' },
];

export function SpectralPanelNavigator() {
  const { activePanel, setActivePanel, hasMLAccess } = useSpectralPanels();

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
      {/* Capture & Data */}
      {renderGroup('Capture & Data', captureGroup, Activity, 'text-purple-600')}
      
      {/* Analysis */}
      {renderGroup('Analysis', analysisGroup, BarChart3, 'text-blue-600')}

      {/* ML Training (Super User only) */}
      {hasMLAccess && (
        <div className="pt-3 border-t border-border">
          {renderGroup('ML & Training', mlGroup, Brain, 'text-indigo-600')}
        </div>
      )}
    </div>
  );
}
