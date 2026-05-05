import React from 'react';
import { Shield, UserCheck, BarChart3, Activity, Users, CheckSquare, AlertTriangle, GitBranch } from 'lucide-react';
import { cn } from '@/lib/utils';

const tiles = [
  { id: 'purpose', title: 'AI Purpose & Boundaries', description: 'Product declarations & oversight points', icon: Shield },
  { id: 'override', title: 'Human Override', description: 'Accept, override or flag AI outputs', icon: UserCheck },
  { id: 'accountability', title: 'Accountability Dashboard', description: 'Model management & oversight', icon: BarChart3 },
  { id: 'post-deployment', title: 'Post-Deployment', description: 'Performance trends & drift alerts', icon: Activity },
  { id: 'bias', title: 'Bias & Subpopulation', description: 'BODH benchmarking analysis', icon: Users },
  { id: 'ground-truth', title: 'Ground Truth', description: 'Validation sources & status', icon: CheckSquare },
  { id: 'stress', title: 'Stress & Failure Testing', description: 'Edge cases & failure modes', icon: AlertTriangle },
  { id: 'registry', title: 'Model Registry', description: 'Version history & traceability', icon: GitBranch },
];

interface GovernanceTileNavigatorProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const GovernanceTileNavigator: React.FC<GovernanceTileNavigatorProps> = ({ selectedId, onSelect }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {tiles.map((tile) => {
        const isActive = selectedId === tile.id;
        const Icon = tile.icon;
        return (
          <button
            key={tile.id}
            onClick={() => onSelect(tile.id)}
            className={cn(
              'flex flex-col items-center justify-center gap-2 rounded-xl p-4 min-h-[88px] transition-all duration-200 text-center',
              isActive
                ? 'bg-[hsl(var(--united-navy))] border-2 border-[hsl(var(--united-gold))] text-white shadow-lg'
                : 'bg-white border border-border text-foreground hover:border-[hsl(var(--united-navy))] hover:shadow-md dark:bg-white/5 dark:text-white dark:border-white/20'
            )}
          >
            <Icon className="h-6 w-6 shrink-0" />
            <span className="text-xs font-semibold leading-tight">{tile.title}</span>
            <span className={cn('text-[10px] leading-tight', isActive ? 'opacity-70' : 'text-muted-foreground')}>{tile.description}</span>
          </button>
        );
      })}
    </div>
  );
};
