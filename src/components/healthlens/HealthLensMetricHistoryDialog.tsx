import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { type BandedMetric } from '@/hooks/useHealthLensData';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

type TimeRange = '1W' | '1M' | '3M' | '1Y';

const TIME_RANGES: { key: TimeRange; label: string; days: number }[] = [
  { key: '1W', label: '1W', days: 7 },
  { key: '1M', label: '1M', days: 30 },
  { key: '3M', label: '3M', days: 90 },
  { key: '1Y', label: '1Y', days: 365 },
];

interface Props {
  metric: BandedMetric | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HealthLensMetricHistoryDialog({ metric, open, onOpenChange }: Props) {
  const [range, setRange] = useState<TimeRange>('1M');

  const hasDualLines = !!metric?.secondaryHistory;

  const filteredData = useMemo(() => {
    if (!metric) return [];
    const days = TIME_RANGES.find(r => r.key === range)!.days;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const primary = metric.history
      .filter(h => new Date(h.date) >= cutoff)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const secondaryMap = new Map(
      (metric.secondaryHistory ?? [])
        .filter(h => new Date(h.date) >= cutoff)
        .map(h => [h.date, h.value])
    );

    return primary.map(h => ({
      date: new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: h.value,
      ...(hasDualLines ? { secondary: secondaryMap.get(h.date) ?? null } : {}),
    }));
  }, [metric, range, hasDualLines]);

  if (!metric) return null;

  // Parse range bounds for reference lines
  const rangeParts = metric.valueRange.split('–').map(s => parseFloat(s.trim().split('/')[0].trim()));
  const rangeLow = rangeParts[0];
  const rangeHigh = rangeParts.length > 1 ? rangeParts[1] : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg w-full">
        <DialogHeader>
          <DialogTitle className="text-base">{metric.label} — History</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Range: {metric.valueRange} {metric.unit}
          </p>
        </DialogHeader>

        {/* Time Range Toggle */}
        <div className="flex gap-1 bg-muted rounded-lg p-1">
          {TIME_RANGES.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setRange(key)}
              className={`flex-1 text-xs font-medium py-1.5 rounded-md transition-colors min-h-[32px] ${
                range === key
                  ? 'bg-[hsl(var(--united-navy))] text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Trend Chart */}
        <div className="h-48 w-full">
          {filteredData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  formatter={(value: number, name: string) => {
                    const label = name === 'secondary' ? (metric.secondaryLabel ?? 'Secondary') : (hasDualLines ? 'Systolic' : metric.label);
                    return [`${value} ${metric.unit}`, label];
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="hsl(213, 80%, 20%)"
                  strokeWidth={2}
                  dot={{ fill: 'hsl(213, 80%, 20%)', r: 4 }}
                  activeDot={{ r: 6, fill: 'hsl(45, 90%, 50%)' }}
                  name={hasDualLines ? 'Systolic' : metric.label}
                />
                {hasDualLines && (
                  <Line
                    type="monotone"
                    dataKey="secondary"
                    stroke="hsl(200, 70%, 50%)"
                    strokeWidth={2}
                    dot={{ fill: 'hsl(200, 70%, 50%)', r: 4 }}
                    activeDot={{ r: 6, fill: 'hsl(45, 90%, 50%)' }}
                    name={metric.secondaryLabel ?? 'Secondary'}
                  />
                )}
                {!isNaN(rangeLow) && (
                  <ReferenceLine y={rangeLow} stroke="hsl(45, 90%, 50%)" strokeDasharray="4 4" label={{ value: 'Low', fontSize: 10, fill: 'hsl(45, 90%, 50%)' }} />
                )}
                {rangeHigh && !isNaN(rangeHigh) && (
                  <ReferenceLine y={rangeHigh} stroke="hsl(45, 90%, 50%)" strokeDasharray="4 4" label={{ value: 'High', fontSize: 10, fill: 'hsl(45, 90%, 50%)' }} />
                )}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
              No data for this time range
            </div>
          )}
        </div>

        {/* Readings Table */}
        <div className="rounded-lg border border-border overflow-hidden max-h-48 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0">
              <tr className="bg-muted/50">
                <th className="text-left px-3 py-2 font-medium text-muted-foreground">Date</th>
                {hasDualLines ? (
                  <>
                    <th className="text-right px-3 py-2 font-medium text-muted-foreground">Systolic</th>
                    <th className="text-right px-3 py-2 font-medium text-muted-foreground">Diastolic</th>
                  </>
                ) : (
                  <th className="text-right px-3 py-2 font-medium text-muted-foreground">Value</th>
                )}
                <th className="text-right px-3 py-2 font-medium text-muted-foreground">Unit</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.length > 0 ? (
                [...filteredData].reverse().map((h, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-3 py-2">{h.date}</td>
                    {hasDualLines ? (
                      <>
                        <td className="px-3 py-2 text-right font-medium">{h.value}</td>
                        <td className="px-3 py-2 text-right font-medium">{(h as any).secondary ?? '—'}</td>
                      </>
                    ) : (
                      <td className="px-3 py-2 text-right font-medium">{h.value}</td>
                    )}
                    <td className="px-3 py-2 text-right text-muted-foreground">{metric.unit}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={3} className="px-3 py-4 text-center text-muted-foreground">No readings in this period</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
