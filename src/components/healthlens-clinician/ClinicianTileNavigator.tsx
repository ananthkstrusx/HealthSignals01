import { Heart, Activity, Brain, Beaker, Moon, LineChart, Lightbulb, GitBranch, Shield, CheckCircle, ListChecks, Clock, Settings } from 'lucide-react';

export type ClinicianTileId = 'vitals' | 'recovery' | 'cognitive' | 'metabolic' | 'circadian' | 'predictive' | 'ai-insights' | 'system-impact' | 'care-pathways' | 'tasks' | 'timeline' | 'consent';

interface Props {
  selected: ClinicianTileId | null;
  onSelect: (id: ClinicianTileId | null) => void;
  onOpenOthers: () => void;
}

const tiles: { id: ClinicianTileId; label: string; icon: typeof Heart }[] = [
  { id: 'vitals', label: 'Vitals', icon: Heart },
  { id: 'recovery', label: 'Recovery', icon: Activity },
  { id: 'cognitive', label: 'Cognitive', icon: Brain },
  { id: 'metabolic', label: 'Metabolic', icon: Beaker },
  { id: 'circadian', label: 'Circadian', icon: Moon },
  { id: 'predictive', label: 'Predictive', icon: LineChart },
  { id: 'ai-insights', label: 'AI Insights', icon: Lightbulb },
  { id: 'system-impact', label: 'System Impact', icon: GitBranch },
  { id: 'care-pathways', label: 'Care Pathways', icon: CheckCircle },
  { id: 'tasks', label: 'Tasks', icon: ListChecks },
  { id: 'timeline', label: 'Timeline', icon: Clock },
  { id: 'consent', label: 'Consent', icon: Shield },
];

export function ClinicianTileNavigator({ selected, onSelect, onOpenOthers }: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {tiles.map(({ id, label, icon: Icon }) => {
          const isActive = selected === id;
          return (
            <button
              key={id}
              onClick={() => onSelect(isActive ? null : id)}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-all min-h-[44px] text-left ${
                isActive
                  ? 'bg-[hsl(var(--united-navy))] text-white border-[hsl(var(--united-navy))] shadow-md'
                  : 'bg-card text-card-foreground border-border hover:border-[hsl(var(--united-navy))]/30 hover:shadow-sm'
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-[hsl(var(--united-gold))]' : 'text-muted-foreground'}`} />
              <span className="text-sm font-medium">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Others tile */}
      <button
        onClick={onOpenOthers}
        className="w-full flex items-center gap-3 p-3 rounded-xl border border-border bg-card text-card-foreground hover:border-[hsl(var(--united-navy))]/30 hover:shadow-sm transition-all min-h-[44px] text-left"
      >
        <Settings className="h-5 w-5 shrink-0 text-muted-foreground" />
        <span className="text-sm font-medium">Clinical Actions & Settings</span>
      </button>
    </div>
  );
}
