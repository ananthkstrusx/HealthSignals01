import { type HealthLensClinicianData } from '@/hooks/useHealthLensClinicianData';
import { type HealthBand } from '@/hooks/useHealthLensData';
import { Heart, Activity, Moon, Brain, AlertTriangle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';

interface Props { data: HealthLensClinicianData; }

const bandColor = (b: HealthBand) => {
  switch (b) {
    case 'Optimal': return 'bg-green-500';
    case 'Normal': return 'bg-green-400';
    case 'Watch': return 'bg-yellow-500';
    case 'Elevated': return 'bg-orange-500';
    case 'Low': return 'bg-blue-400';
    case 'Risk': return 'bg-red-500';
  }
};

const trendArrow = (t: string) => t === 'improving' ? '↑' : t === 'declining' ? '↓' : '→';

const items = [
  { key: 'cphi', label: 'Overall Health', icon: Heart, tooltip: 'CPHI — Composite health index. Normal Range: 75–100.' },
  { key: 'recovery', label: 'Recovery', icon: Activity, tooltip: 'Recovery Score — how well the body has recovered.' },
  { key: 'circadian', label: 'Circadian', icon: Moon, tooltip: 'Rhythm Alignment Index — internal clock alignment.' },
  { key: 'cognitive', label: 'Cognitive', icon: Brain, tooltip: 'Cognitive Readiness — mental alertness and capacity.' },
  { key: 'alerts', label: 'Alerts', icon: AlertTriangle, tooltip: 'Clinical alerts requiring attention.' },
] as const;

export function ClinicianRiskSnapshotStrip({ data }: Props) {
  const getBand = (key: string): HealthBand => {
    switch (key) {
      case 'cphi': return data.overallStatus;
      case 'recovery': return data.recovery.recoveryScore.band;
      case 'circadian': return data.circadian.rhythmAlignment.band;
      case 'cognitive': return data.cognitive.readiness.band;
      case 'alerts': return data.alerts.length > 0 ? 'Risk' : 'Normal';
      default: return 'Normal';
    }
  };

  const getValue = (key: string): string => {
    switch (key) {
      case 'cphi': return `${data.cphiScore}`;
      case 'recovery': return data.recovery.recoveryScore.valueRange;
      case 'circadian': return data.circadian.rhythmAlignment.valueRange;
      case 'cognitive': return data.cognitive.readiness.valueRange;
      case 'alerts': return `${data.alerts.length}`;
      default: return '';
    }
  };

  return (
    <TooltipProvider>
      <div className="grid grid-cols-5 gap-2">
        {items.map(({ key, label, icon: Icon, tooltip }) => {
          const band = getBand(key);
          return (
            <Tooltip key={key}>
              <TooltipTrigger asChild>
                <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-card border border-border text-center min-h-[44px]">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">{label}</span>
                  <div className="flex items-center gap-1">
                    <span className={`inline-block w-2 h-2 rounded-full ${bandColor(band)}`} />
                    <span className="text-xs font-semibold">{getValue(key)}</span>
                    <span className="text-[10px] text-muted-foreground">{trendArrow(data.trend)}</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{band}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-[200px] text-xs"><p>{tooltip}</p><p className="mt-1">Confidence: {Math.round(data.confidence * 100)}%</p></TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
