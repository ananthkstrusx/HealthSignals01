import { Globe, TrendingUp, Lightbulb, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export type PanelType = 'overview' | 'predict' | 'insights' | 'admin';

interface PanelNavigatorProps {
  activePanel: PanelType;
  onPanelChange: (panel: PanelType) => void;
  showAdmin?: boolean;
}

const panels = [
  { id: 'overview' as const, label: 'My Digital Twin', shortLabel: 'Overview', icon: Globe, description: 'Current health state' },
  { id: 'predict' as const, label: 'Predict & Simulate', shortLabel: 'Predict', icon: TrendingUp, description: 'Future trajectories' },
  { id: 'insights' as const, label: 'Insights & Coaching', shortLabel: 'Insights', icon: Lightbulb, description: 'AI recommendations' },
  { id: 'admin' as const, label: 'Cohort Intelligence', shortLabel: 'Admin', icon: Users, description: 'Population analytics' },
];

// United Airlines colors
const UA_NAVY = "hsl(210, 100%, 13%)";
const UA_GOLD = "hsl(45, 50%, 52%)";
const UA_NAVY_DARK = "hsl(210, 100%, 9%)";

export function PanelNavigator({ activePanel, onPanelChange, showAdmin = false }: PanelNavigatorProps) {
  const visiblePanels = showAdmin ? panels : panels.filter(p => p.id !== 'admin');

  return (
    <div className="w-full">
      {/* Desktop Tile Navigation */}
      <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-3">
        {visiblePanels.map(panel => {
          const Icon = panel.icon;
          const isActive = activePanel === panel.id;
          
          return (
            <button
              key={panel.id}
              onClick={() => onPanelChange(panel.id)}
              className={cn(
                "relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200",
                "hover:scale-[1.02] hover:shadow-lg",
                isActive 
                  ? "text-white shadow-lg border-[hsl(45,50%,52%)]"
                  : "bg-white dark:bg-white/5 text-[hsl(210,100%,13%)] dark:text-white border-[hsl(210,100%,13%)] dark:border-white/20 hover:border-[hsl(45,50%,52%)]"
              )}
              style={{
                backgroundColor: isActive ? UA_NAVY : undefined,
              }}
            >
              {isActive && (
                <div 
                  className="absolute inset-x-0 bottom-0 h-1 rounded-b-lg"
                  style={{ backgroundColor: UA_GOLD }}
                />
              )}
              <div 
                className={cn(
                  "p-2.5 rounded-lg",
                  isActive ? "bg-white/10" : "bg-[hsl(210,100%,13%)]/5 dark:bg-white/10"
                )}
              >
                <Icon className={cn("h-5 w-5", isActive ? "text-white" : "text-[hsl(210,100%,13%)] dark:text-white")} />
              </div>
              <div className="text-center">
                <span className={cn("font-semibold text-sm block", !isActive && "dark:text-white")}>{panel.label}</span>
                <span className={cn(
                  "text-xs mt-0.5 block",
                  isActive ? "text-white/70" : "text-muted-foreground dark:text-white/70"
                )}>
                  {panel.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mobile Tile Navigation */}
      <div className="sm:hidden grid grid-cols-2 gap-2">
        {visiblePanels.map(panel => {
          const Icon = panel.icon;
          const isActive = activePanel === panel.id;
          
          return (
            <button
              key={panel.id}
              onClick={() => onPanelChange(panel.id)}
              className={cn(
                "relative flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all",
                isActive 
                  ? "text-white shadow-md border-[hsl(45,50%,52%)]"
                  : "bg-white dark:bg-white/5 text-[hsl(210,100%,13%)] dark:text-white border-[hsl(210,100%,13%)] dark:border-white/20"
              )}
              style={{
                backgroundColor: isActive ? UA_NAVY : undefined,
              }}
            >
              {isActive && (
                <div 
                  className="absolute inset-x-0 bottom-0 h-1 rounded-b-lg"
                  style={{ backgroundColor: UA_GOLD }}
                />
              )}
              <Icon className={cn("h-5 w-5", isActive ? "text-white" : "text-[hsl(210,100%,13%)] dark:text-white")} />
              <span className={cn("font-medium text-xs", !isActive && "dark:text-white")}>{panel.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
