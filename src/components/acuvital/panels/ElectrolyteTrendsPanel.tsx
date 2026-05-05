/**
 * Electrolyte Trends Panel
 * 
 * Standalone panel for displaying historical electrolyte trends
 * with period selection (Week/Month/Quarter/Year)
 */

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Zap, BarChart3 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAcuVitalHistoricalData, TimePeriod } from '@/hooks/acuvital/useAcuVitalHistoricalData';
import { ElectrolyteTrendChart } from './ElectrolyteTrendChart';

// ============================================================================
// ELECTROLYTE METRICS CONFIG
// ============================================================================

interface ElectrolyteMetric {
  id: string;
  label: string;
  unit: string;
  normalRange: { min: number; max: number };
  color: string;
}

const ELECTROLYTE_METRICS: ElectrolyteMetric[] = [
  { id: 'sodium', label: 'Sodium', unit: 'mEq/L', normalRange: { min: 136, max: 145 }, color: '#06b6d4' },
  { id: 'potassium', label: 'Potassium', unit: 'mEq/L', normalRange: { min: 3.5, max: 5.0 }, color: '#a855f7' },
  { id: 'chloride', label: 'Chloride', unit: 'mEq/L', normalRange: { min: 98, max: 106 }, color: '#3b82f6' },
  { id: 'calcium', label: 'Calcium', unit: 'mg/dL', normalRange: { min: 8.5, max: 10.5 }, color: '#22c55e' },
  { id: 'magnesium', label: 'Magnesium', unit: 'mg/dL', normalRange: { min: 1.7, max: 2.2 }, color: '#fb923c' },
];

// ============================================================================
// PERIOD MAPPING
// ============================================================================

type UIPeriod = 'week' | 'month' | 'quarter' | 'year';

const PERIOD_LABELS: Record<UIPeriod, string> = {
  week: 'Week',
  month: 'Month',
  quarter: 'Quarter',
  year: 'Year',
};

function uiPeriodToApiPeriod(period: UIPeriod): TimePeriod {
  switch (period) {
    case 'week': return '7d';
    case 'month': return '30d';
    case 'quarter': return '90d';
    case 'year': return '1y';
  }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

interface ElectrolyteTrendsPanelProps {
  userId?: string;
}

export function ElectrolyteTrendsPanel({ userId }: ElectrolyteTrendsPanelProps) {
  const { user } = useAuth();
  const effectiveUserId = userId || user?.id;
  const [period, setPeriod] = useState<UIPeriod>('month');

  // Fetch historical data with selected period
  const { data: historicalData, isLoading } = useAcuVitalHistoricalData(
    effectiveUserId,
    uiPeriodToApiPeriod(period)
  );

  // Prepare chart data for each electrolyte
  const electrolyteChartData = useMemo(() => {
    return ELECTROLYTE_METRICS.map(metric => {
      const trendData = historicalData?.electrolytes?.[metric.id] || [];
      return {
        ...metric,
        trendData: trendData.map(d => ({
          timestamp: d.timestamp,
          value: d.value,
          confidence: d.confidence,
        })),
      };
    });
  }, [historicalData]);

  // Check if any metric has trend data
  const hasTrendData = electrolyteChartData.some(m => m.trendData.length > 0);

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-united-gold" />
            Electrolyte Trends
          </CardTitle>
          
          {/* Period Selector */}
          <Tabs value={period} onValueChange={(v) => setPeriod(v as UIPeriod)}>
            <TabsList className="h-8 bg-muted/50">
              {Object.entries(PERIOD_LABELS).map(([key, label]) => (
                <TabsTrigger 
                  key={key} 
                  value={key} 
                  className="text-xs px-3 data-[state=active]:bg-united-gold data-[state=active]:text-united-navy"
                >
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="text-center py-12 text-sm text-muted-foreground animate-pulse">
            Loading trend data...
          </div>
        ) : !hasTrendData ? (
          <div className="text-center py-12">
            <div className="flex flex-col items-center gap-3">
              <div className="p-4 rounded-full bg-muted/50">
                <BarChart3 className="h-8 w-8 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">No trend data available</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Complete scans to view historical electrolyte trends
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {electrolyteChartData
              .filter(m => m.trendData.length > 0)
              .map(metric => (
                <ElectrolyteTrendChart
                  key={metric.id}
                  metricId={metric.id}
                  label={metric.label}
                  unit={metric.unit}
                  data={metric.trendData}
                  normalRange={metric.normalRange}
                  color={metric.color}
                />
              ))}
          </div>
        )}

        {/* Non-diagnostic disclaimer */}
        <div className="mt-4 pt-3 border-t border-border">
          <p className="text-[10px] text-muted-foreground italic text-center">
            AI Estimate – Not for Diagnostics. Trends are for informational purposes only.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default ElectrolyteTrendsPanel;
