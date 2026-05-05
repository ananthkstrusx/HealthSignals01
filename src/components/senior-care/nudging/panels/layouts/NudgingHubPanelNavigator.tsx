import { 
  Brain, Users, Activity, Database, ClipboardCheck, Bell, 
  History, Cpu, Target, Zap, Gift, LucideIcon 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useNudgingHubPanels } from '../context/useNudgingHubPanels';
import type { NudgingHubPanel } from '../types/NudgingHubState';

interface PanelConfig {
  id: NudgingHubPanel;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

// AI & Agents Group
const aiAgentsGroup: PanelConfig[] = [
  { id: 'gracelink', label: 'GraceLink AI', icon: Brain, badge: 'Admin' },
  { id: 'specialized', label: 'Specialized Agents', icon: Users },
  { id: 'agent-tester', label: 'Agent Tester', icon: Activity },
];

// Data & Compliance Group
const dataComplianceGroup: PanelConfig[] = [
  { id: 'real-data', label: 'Real Data', icon: Database },
  { id: 'compliance', label: 'Compliance', icon: ClipboardCheck },
  { id: 'nudges', label: 'Senior Nudges', icon: Bell },
  { id: 'history', label: 'History', icon: History },
];

// ML & Advanced Group (Super User only)
const mlAdvancedGroup: PanelConfig[] = [
  { id: 'pytorch', label: 'PyTorch AI', icon: Cpu, badge: 'Admin' },
  { id: 'fogg', label: 'Fogg Model', icon: Target, badge: 'Admin' },
  { id: 'fwpr', label: 'FWPR Advanced', icon: Zap, badge: 'Admin' },
  { id: 'rewards', label: 'Team Rewards', icon: Gift, badge: 'Admin' },
];

export function NudgingHubPanelNavigator() {
  const { activePanel, setActivePanel, isSuperUser } = useNudgingHubPanels();

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;

    // Skip gracelink for non-super users
    if (panel.id === 'gracelink' && !isSuperUser) return null;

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
    const visiblePanels = panels.filter(p => {
      if (p.id === 'gracelink' && !isSuperUser) return false;
      return true;
    });
    
    if (visiblePanels.length === 0) return null;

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
      {/* AI & Agents */}
      {renderGroup('AI & Agents', aiAgentsGroup, Brain, 'text-purple-600')}
      
      {/* Data & Compliance */}
      {renderGroup('Data & Compliance', dataComplianceGroup, Database, 'text-blue-600')}

      {/* ML & Advanced (Super User only) */}
      {isSuperUser && (
        <div className="pt-3 border-t border-border">
          {renderGroup('ML & Advanced', mlAdvancedGroup, Cpu, 'text-indigo-600')}
        </div>
      )}
    </div>
  );
}
