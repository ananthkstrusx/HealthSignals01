import { useState } from 'react';
import { type HealthLensData, type BandedMetric, type HealthBand } from '@/hooks/useHealthLensData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Info } from 'lucide-react';
import { HealthLensMetricHistoryDialog } from '../HealthLensMetricHistoryDialog';

interface Props {
  data: HealthLensData;
  category: 'vitals' | 'recovery' | 'metabolic';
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

export function HealthLensVitalsPanel({ data, category }: Props) {
  const [historyMetric, setHistoryMetric] = useState<BandedMetric | null>(null);

  return (
    <>
      <div className="space-y-4">
        {category === 'vitals' && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Vitals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0">
              <MetricRow metric={data.vitals.heartRate} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.vitals.bloodPressure} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.vitals.hrv} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.vitals.spO2} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.vitals.respiratoryRate} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.vitals.temperature} onClickHistory={setHistoryMetric} />
            </CardContent>
          </Card>
        )}

        {category === 'recovery' && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Recovery & Stress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0">
              <MetricRow metric={data.recovery.recoveryScore} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.recovery.stressLevel} onClickHistory={setHistoryMetric} />
            </CardContent>
          </Card>
        )}

        {category === 'metabolic' && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Metabolic Biomarkers</CardTitle>
            </CardHeader>
            <CardContent className="space-y-0">
              <MetricRow metric={data.metabolic.hemoglobin} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.metabolic.glucose} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.metabolic.hba1c} onClickHistory={setHistoryMetric} />
              <MetricRow metric={data.metabolic.cholesterol} onClickHistory={setHistoryMetric} />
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
