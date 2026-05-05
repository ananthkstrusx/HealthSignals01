import { 
  UserPlus, Activity, Users, FileText, Cloud, Signal, Video, LucideIcon 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useMultiScanPanels } from '../context/useMultiScanPanels';
import type { MultiScanPanel } from '../types/MultiScanState';

interface PanelConfig {
  id: MultiScanPanel;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

// Setup & Capture Group
const setupCaptureGroup: PanelConfig[] = [
  { id: 'onboarding', label: 'Onboarding', icon: UserPlus },
  { id: 'scan', label: 'SpectraSense Scan', icon: Video },
];

// Management & Results Group
const managementResultsGroup: PanelConfig[] = [
  { id: 'management', label: 'Management', icon: Users },
  { id: 'results', label: 'Results', icon: FileText },
];

// Super User Group
const superUserGroup: PanelConfig[] = [
  { id: 'cloud-sync', label: 'Cloud Sync', icon: Cloud, badge: 'Admin' },
  { id: 'vfsqi', label: 'AV-SQI', icon: Signal, badge: 'Admin' },
];

export function MultiScanPanelNavigator() {
  const { activePanel, setActivePanel, isSuperUser } = useMultiScanPanels();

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

  const renderGroup = (title: string, panels: PanelConfig[], icon?: LucideIcon) => {
    const IconComponent = icon;
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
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
      {/* Setup & Capture */}
      {renderGroup('Setup & Capture', setupCaptureGroup, Video)}
      
      {/* Management & Results */}
      {renderGroup('Management & Results', managementResultsGroup, FileText)}

      {/* Super User Panels */}
      {isSuperUser && (
        <div className="pt-3 border-t border-border">
          {renderGroup('Super User', superUserGroup, Activity)}
        </div>
      )}
    </div>
  );
}
