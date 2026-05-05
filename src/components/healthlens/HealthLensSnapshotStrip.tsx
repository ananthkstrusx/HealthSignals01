import { type HealthLensData, type HealthBand } from '@/hooks/useHealthLensData';
import { Heart, Activity, Moon, Brain, AlertTriangle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';

interface Props {
  data: HealthLensData;
}

const bandColor = (band: HealthBand) => {
  switch (band) {
    case 'Optimal': return 'bg-green-500';
    case 'Normal': return 'bg-green-400';
    case 'Watch': return 'bg-yellow-500';
    case 'Elevated': return 'bg-orange-500';
    case 'Low': return 'bg-blue-400';
    case 'Risk': return 'bg-red-500';
  }
};

const trendArrow = (trend: string) => {
  switch (trend) {
    case 'improving': return '↑';
    case 'declining': return '↓';
    default: return '→';
  }
};

const items = [
  {
    key: 'cphi',
    label: 'Overall Health',
    icon: Heart,
    tooltip: 'CPHI (Continuous Predictive Health Index) — Composite of heart health, recovery, stress, and circadian rhythm. Normal Range: 75–100.',
  },
  { key: 'recovery', label: 'Recovery', icon: Activity, tooltip: 'Recovery Score — measures how well your body has recovered from recent physical and mental stressors.' },
  { key: 'circadian', label: 'Circadian', icon: Moon, tooltip: 'Circadian Rhythm Alignment — how well your internal body clock aligns with your daily routine.' },
  { key: 'cognitive', label: 'Cognitive', icon: Brain, tooltip: 'Cognitive Readiness — your mental alertness and capacity for focused tasks.' },
  { key: 'alerts', label: 'Alerts', icon: AlertTriangle, tooltip: 'Health Alerts — flags any metrics that need attention based on your latest scan.' },
] as const;

export function HealthLensSnapshotStrip({ data }: Props) {
  const getBandForItem = (key: string): HealthBand => {
    switch (key) {
      case 'cphi': return data.overallStatus;
      case 'recovery': return data.recovery.recoveryScore.band;
      case 'circadian': return data.circadian.rhythmAlignment.band;
      case 'cognitive': return data.cognitive.readiness.band;
      case 'alerts': return data.insights.some(i => i.severity === 'risk') ? 'Risk' : data.insights.some(i => i.severity === 'watch') ? 'Watch' : 'Normal';
      default: return 'Normal';
    }
  };

  // Derive CPHI numeric score from confidence (0-1 → 50-100 scale)
  const cphiScore = Math.round(data.confidence * 100);

  return (
    <TooltipProvider>
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none -mx-1 px-1">
        {items.map(({ key, label, icon: Icon, tooltip }) => {
          const band = getBandForItem(key);
          return (
            <Tooltip key={key}>
              <TooltipTrigger asChild>
                <div className="flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg bg-card border border-border shadow-sm min-w-[120px] min-h-[44px] cursor-help">
                  <Icon className="h-4 w-4 text-[hsl(var(--united-gold))]" />
                  <div className="flex flex-col">
                    <span className="text-[10px] text-muted-foreground">{label}</span>
                    <div className="flex items-center gap-1.5">
                      <div className={`w-2 h-2 rounded-full ${bandColor(band)}`} />
                      {key === 'cphi' && (
                        <span className="text-xs font-bold">{cphiScore}</span>
                      )}
                      <span className="text-xs font-medium">{band}</span>
                      <span className="text-[10px] text-muted-foreground ml-1">{trendArrow(data.trend)}</span>
                    </div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs text-sm">
                <p>{tooltip}</p>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
