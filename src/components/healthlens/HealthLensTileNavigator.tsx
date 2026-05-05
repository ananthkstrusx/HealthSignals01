import { Heart, Activity, Brain, Beaker, Moon, LineChart, Lightbulb, GitBranch, Shield, CheckCircle } from 'lucide-react';

export type HealthLensTileId = 'vitals' | 'recovery' | 'cognitive' | 'metabolic' | 'circadian' | 'predictive' | 'insights' | 'system-impact' | 'actions' | 'consent';

interface Props {
  selected: HealthLensTileId | null;
  onSelect: (id: HealthLensTileId | null) => void;
}

const tiles: { id: HealthLensTileId; label: string; icon: typeof Heart }[] = [
  { id: 'vitals', label: 'Vitals', icon: Heart },
  { id: 'recovery', label: 'Recovery', icon: Activity },
  { id: 'cognitive', label: 'Cognitive', icon: Brain },
  { id: 'metabolic', label: 'Metabolic', icon: Beaker },
  { id: 'circadian', label: 'Circadian', icon: Moon },
  { id: 'predictive', label: 'Predictive', icon: LineChart },
  { id: 'insights', label: 'Insights', icon: Lightbulb },
  { id: 'system-impact', label: 'System Impact', icon: GitBranch },
  { id: 'actions', label: 'Actions', icon: CheckCircle },
  { id: 'consent', label: 'Consent', icon: Shield },
];

export function HealthLensTileNavigator({ selected, onSelect }: Props) {
  return (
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
  );
}
