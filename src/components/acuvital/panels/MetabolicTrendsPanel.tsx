/**
 * Metabolic Trends Panel
 * 
 * Standalone panel for displaying historical metabolic biomarker trends
 * with period selection (Week/Month/Quarter/Year)
 * 
 * Core 4: Hemoglobin, HbA1c, Blood Glucose, Total Cholesterol
 */

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Droplets, BarChart3 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAcuVitalHistoricalData, TimePeriod } from '@/hooks/acuvital/useAcuVitalHistoricalData';
import { MetabolicTrendChart } from './MetabolicTrendChart';

// ============================================================================
// METABOLIC METRICS CONFIG (Core 4)
// ============================================================================

interface MetabolicMetric {
  id: string;
  label: string;
  unit: string;
  normalRange: { min: number; max: number };
  color: string;
}

const METABOLIC_METRICS: MetabolicMetric[] = [
  { id: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL', normalRange: { min: 12, max: 16 }, color: '#dc2626' },
  { id: 'hba1c', label: 'HbA1c', unit: '%', normalRange: { min: 4.0, max: 5.6 }, color: '#ea580c' },
  { id: 'glucose', label: 'Blood Glucose', unit: 'mg/dL', normalRange: { min: 70, max: 100 }, color: '#ca8a04' },
  { id: 'cholesterol', label: 'Total Cholesterol', unit: 'mg/dL', normalRange: { min: 125, max: 200 }, color: '#65a30d' },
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

interface MetabolicTrendsPanelProps {
  userId?: string;
}

export function MetabolicTrendsPanel({ userId }: MetabolicTrendsPanelProps) {
  const { user } = useAuth();
  const effectiveUserId = userId || user?.id;
  const [period, setPeriod] = useState<UIPeriod>('month');

  // Fetch historical data with selected period
  const { data: historicalData, isLoading } = useAcuVitalHistoricalData(
    effectiveUserId,
    uiPeriodToApiPeriod(period)
  );

  // Prepare chart data for each metabolic biomarker - maps to correct DB metric_type
  const metabolicChartData = useMemo(() => {
    return METABOLIC_METRICS.map(metric => {
      // Get trend data from metabolic category using the exact metric ID
      const trendData = historicalData?.metabolic?.[metric.id] || [];
      console.log(`📊 MetabolicTrend ${metric.id}:`, trendData.length, 'points');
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
  const hasTrendData = metabolicChartData.some(m => m.trendData.length > 0);

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-united-gold" />
            Metabolic Trends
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
          <div className="h-48 flex items-center justify-center">
            <div className="animate-pulse text-muted-foreground">Loading trend data...</div>
          </div>
        ) : !hasTrendData ? (
          <div className="h-48 flex flex-col items-center justify-center text-center">
            <Droplets className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">
              No trend data available
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Complete scans to view historical metabolic trends
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {metabolicChartData.map((metric) => (
              <MetabolicTrendChart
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
        
        {/* AI Estimate Disclaimer */}
        <div className="mt-4 pt-3 border-t text-center">
          <span className="text-[10px] text-muted-foreground italic">
            AI Estimate – Not for Diagnostics
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export default MetabolicTrendsPanel;
