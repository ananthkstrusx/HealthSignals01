import { type HealthLensData, type HealthBand } from '@/hooks/useHealthLensData';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface Props {
  data: HealthLensData;
}

const statusConfig: Record<HealthBand, { color: string; bg: string }> = {
  Optimal: { color: 'text-green-400', bg: 'bg-green-500/20' },
  Normal: { color: 'text-green-300', bg: 'bg-green-500/15' },
  Watch: { color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
  Elevated: { color: 'text-orange-400', bg: 'bg-orange-500/20' },
  Low: { color: 'text-blue-400', bg: 'bg-blue-500/20' },
  Risk: { color: 'text-red-400', bg: 'bg-red-500/20' },
};

export function HealthLensSummaryCard({ data }: Props) {
  const config = statusConfig[data.overallStatus];
  const TrendIcon = data.trend === 'improving' ? TrendingUp : data.trend === 'declining' ? TrendingDown : Minus;

  return (
    <Card className="bg-[hsl(var(--united-navy))]/90 backdrop-blur-sm text-white border-none shadow-xl">
      <CardContent className="p-5 space-y-4">
        {/* Status Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Badge className={`${config.bg} ${config.color} border-none text-sm font-semibold px-3 py-1`}>
              {data.overallStatus}
            </Badge>
            <div className="flex items-center gap-1 text-white/70">
              <TrendIcon className="h-4 w-4" />
              <span className="text-xs capitalize">{data.trend}</span>
            </div>
          </div>
          <span className="text-xs text-white/50">
            Confidence: {Math.round(data.confidence * 100)}%
          </span>
        </div>

        {/* Top 3 Insights */}
        <div className="space-y-2">
          {data.insights.slice(0, 3).map((insight) => (
            <div key={insight.id} className="flex items-start gap-2">
              <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                insight.severity === 'risk' ? 'bg-red-400' : insight.severity === 'watch' ? 'bg-yellow-400' : 'bg-green-400'
              }`} />
              <span className="text-sm text-white/80">{insight.text}</span>
            </div>
          ))}
        </div>

        {/* COA Disclaimer */}
        <div className="flex items-center gap-2 pt-2 border-t border-white/10">
          <ShieldCheck className="h-3.5 w-3.5 text-[hsl(var(--united-gold))] shrink-0" />
          <span className="text-[10px] text-white/50">{data.coaDisclaimer}</span>
        </div>
      </CardContent>
    </Card>
  );
}
