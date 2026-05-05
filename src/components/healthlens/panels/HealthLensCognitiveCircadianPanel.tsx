import { useState } from 'react';
import { type HealthLensData, type BandedMetric, type HealthBand } from '@/hooks/useHealthLensData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Info } from 'lucide-react';
import { HealthLensMetricHistoryDialog } from '../HealthLensMetricHistoryDialog';

interface Props {
  data: HealthLensData;
  category: 'cognitive' | 'circadian' | 'predictive';
}

const bandBg = (band: HealthBand) => {
  switch (band) {
    case 'Optimal': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
    case 'Normal': return 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300';
    case 'Watch': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
    case 'Elevated': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';
    case 'Low': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
    case 'Risk': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
  }
};

function MetricRow({ metric, onClickHistory }: { metric: BandedMetric; onClickHistory: (m: BandedMetric) => void }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0 min-h-[44px]">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-sm font-medium truncate">{metric.label}</span>
        <Popover>
          <PopoverTrigger asChild>
            <button className="p-1 hover:bg-muted rounded-full min-h-[32px] min-w-[32px] flex items-center justify-center shrink-0">
              <Info className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72 text-sm space-y-2" side="top">
            <p className="font-medium">{metric.label}</p>
            <p className="text-muted-foreground">{metric.explanation}</p>
            <p className="text-xs text-[hsl(var(--united-gold))] font-medium">💡 {metric.whatToDo}</p>
          </PopoverContent>
        </Popover>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => onClickHistory(metric)}
          className="text-xs text-[hsl(var(--united-navy))] dark:text-[hsl(var(--united-gold))] font-medium hover:underline cursor-pointer whitespace-nowrap"
        >
          {metric.valueRange} {metric.unit}
        </button>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${bandBg(metric.band)}`}>
          {metric.band}
        </span>
      </div>
    </div>
  );
}

export function HealthLensCognitiveCircadianPanel({ data, category }: Props) {
  const [historyMetric, setHistoryMetric] = useState<BandedMetric | null>(null);

  return (
    <>
      <div className="space-y-4">
        {category === 'cognitive' && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Cognitive</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0">
              <MetricRow metric={data.cognitive.readiness} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.cognitive.fatigue} onClickHistory={setHistoryMetric} />
            </CardContent>
          </Card>
        )}

        {category === 'circadian' && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Circadian Rhythm</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0">
              <MetricRow metric={data.circadian.rhythmAlignment} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.circadian.sleepQuality} onClickHistory={setHistoryMetric} />
            </CardContent>
          </Card>
        )}

        {category === 'predictive' && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Predictive Risk</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0">
              <MetricRow metric={data.predictive.cardioRisk} onClickHistory={setHistoryMetric} />
            </CardContent>
          </Card>
        )}
      </div>

      <HealthLensMetricHistoryDialog
        metric={historyMetric}
        open={!!historyMetric}
        onOpenChange={(open) => { if (!open) setHistoryMetric(null); }}
      />
    </>
  );
}
