/**
 * Vitals Trends Panel
 * 
 * Standalone panel for displaying historical vital signs trends
 * with period selection (Week/Month/Quarter/Year)
 * Shows numeric values (not risk bands)
 */

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, BarChart3 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAcuVitalHistoricalData, TimePeriod } from '@/hooks/acuvital/useAcuVitalHistoricalData';
import { VitalsTrendChart } from './VitalsTrendChart';

// ============================================================================
// VITALS METRICS CONFIG
// ============================================================================

interface VitalMetric {
  id: string;
  label: string;
  unit: string;
  normalRange: { min: number; max: number };
  color: string;
}

const VITAL_METRICS: VitalMetric[] = [
  { id: 'heart_rate', label: 'Heart Rate', unit: 'bpm', normalRange: { min: 60, max: 100 }, color: '#dc2626' },
  { id: 'systolic_bp', label: 'Systolic BP', unit: 'mmHg', normalRange: { min: 90, max: 140 }, color: '#ea580c' },
  { id: 'diastolic_bp', label: 'Diastolic BP', unit: 'mmHg', normalRange: { min: 60, max: 90 }, color: '#f97316' },
  { id: 'spo2', label: 'SpO₂', unit: '%', normalRange: { min: 95, max: 100 }, color: '#3b82f6' },
  { id: 'respiratory_rate', label: 'Resp Rate', unit: 'br/min', normalRange: { min: 12, max: 20 }, color: '#22c55e' },
  { id: 'temperature', label: 'Temperature', unit: '°C', normalRange: { min: 36.1, max: 37.2 }, color: '#a855f7' },
  { id: 'hrv', label: 'HRV', unit: 'ms', normalRange: { min: 20, max: 100 }, color: '#8b5cf6' },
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

interface VitalsTrendsPanelProps {
  userId?: string;
}

export function VitalsTrendsPanel({ userId }: VitalsTrendsPanelProps) {
  const { user } = useAuth();
  const effectiveUserId = userId || user?.id;
  const [period, setPeriod] = useState<UIPeriod>('month');

  // Fetch historical data with selected period
  const { data: historicalData, isLoading } = useAcuVitalHistoricalData(
    effectiveUserId,
    uiPeriodToApiPeriod(period)
  );

  // Prepare chart data for each vital - maps to correct DB metric_type
  const vitalChartData = useMemo(() => {
    return VITAL_METRICS.map(metric => {
      // Get trend data from vitals category using the exact metric ID
      const trendData = historicalData?.vitals?.[metric.id] || [];
      console.log(`📊 VitalsTrend ${metric.id}:`, trendData.length, 'points');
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
  const hasTrendData = vitalChartData.some(m => m.trendData.length > 0);

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-united-gold" />
            Vital Trends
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
                <Heart className="h-8 w-8 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">No trend data available</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Complete scans to view historical vital trends
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {vitalChartData
              .filter(m => m.trendData.length > 0)
              .map(metric => (
                <VitalsTrendChart
                  key={metric.id}
                  metricId={metric.id}
                  label={metric.label}
                  unit={metric.unit}
                  data={metric.trendData}
                  normalRange={metric.normalRange}
                  color={metric.color}
                  period={period}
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

export default VitalsTrendsPanel;
