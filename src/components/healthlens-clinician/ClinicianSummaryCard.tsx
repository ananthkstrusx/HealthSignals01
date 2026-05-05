import { type HealthLensClinicianData } from '@/hooks/useHealthLensClinicianData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Stethoscope, TrendingDown, TrendingUp, Minus } from 'lucide-react';

interface Props { data: HealthLensClinicianData; }

const statusColor = (s: string) => {
  switch (s) {
    case 'Optimal': return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'Watch': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    case 'Risk': return 'bg-red-500/20 text-red-400 border-red-500/30';
    case 'Critical': return 'bg-red-700/20 text-red-300 border-red-700/30';
    default: return 'bg-muted text-muted-foreground';
  }
};

const TrendIcon = ({ trend }: { trend: string }) => {
  if (trend === 'improving') return <TrendingUp className="h-4 w-4 text-green-400" />;
  if (trend === 'declining') return <TrendingDown className="h-4 w-4 text-red-400" />;
  return <Minus className="h-4 w-4 text-muted-foreground" />;
};

export function ClinicianSummaryCard({ data }: Props) {
  return (
    <Card className="bg-[hsl(var(--united-navy))] text-white border-white/20">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-[hsl(var(--united-gold))]" />
            Clinical Summary
          </CardTitle>
          <Badge className={`${statusColor(data.summaryStatus)} border text-xs`}>
            {data.summaryStatus === 'Watch' ? '🟡' : data.summaryStatus === 'Risk' ? '🔴' : data.summaryStatus === 'Critical' ? '🔴' : '🟢'} {data.summaryStatus}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="space-y-1.5">
          {data.summaryInsights.map((insight, i) => (
            <li key={i} className="text-sm text-white/80 flex items-start gap-2">
              <span className="text-white/40 mt-0.5">•</span>
              {insight}
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-4 pt-1 border-t border-white/10">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-white/50">Trend:</span>
            <TrendIcon trend={data.trend} />
            <span className="text-xs capitalize">{data.trend}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-white/50">Confidence:</span>
            <span className="text-xs font-medium">{Math.round(data.confidence * 100)}%</span>
          </div>
        </div>

        <p className="text-[10px] text-white/30 italic pt-1">
          Signals → Domain Agents → CDIA → Risk → COA → Summary • {data.coaDisclaimer}
        </p>
      </CardContent>
    </Card>
  );
}
