/**
 * Lab Trend Analyzer
 * Analyzes trends in lab values over time
 */

import { supabase } from '@/integrations/supabase/client';

export type TrendDirection = 'rising' | 'falling' | 'stable' | 'insufficient_data';
export type TrendVelocity = 'rapid' | 'moderate' | 'slow' | 'none';
export type TrendForecast = 'improving' | 'worsening' | 'stable' | 'unknown';
export type RiskAlert = 'critical' | 'warning' | 'caution' | 'normal';

export interface TrendDataPoint {
  value: number;
  date: string;
  source: string;
}

export interface TrendAnalysis {
  metricType: string;
  dataPoints: TrendDataPoint[];
  trend: TrendDirection;
  trendSlope: number;
  average: number;
  min: number;
  max: number;
  variance: number;
  changePercent: number;
  velocity?: TrendVelocity;
  forecast?: TrendForecast;
  riskAlert?: RiskAlert;
}

export async function analyzeLabTrend(
  userId: string,
  metricType: string,
  daysBack: number = 90
): Promise<TrendAnalysis> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - daysBack);

  try {
    const { data: anchors } = await supabase
      .from('acuvital_unified_anchors')
      .select('anchor_value, source_date, source_type')
      .eq('user_id', userId)
      .eq('metric_type', metricType)
      .gte('source_date', startDate.toISOString().split('T')[0])
      .order('source_date', { ascending: true });

    const dataPoints: TrendDataPoint[] = (anchors || []).map(a => ({
      value: a.anchor_value,
      date: a.source_date,
      source: a.source_type,
    }));

    if (dataPoints.length < 2) {
      return {
        metricType,
        dataPoints,
        trend: 'insufficient_data',
        trendSlope: 0,
        average: dataPoints[0]?.value || 0,
        min: dataPoints[0]?.value || 0,
        max: dataPoints[0]?.value || 0,
        variance: 0,
        changePercent: 0,
        velocity: 'none',
        forecast: 'unknown',
        riskAlert: 'normal',
      };
    }

    const values = dataPoints.map(d => d.value);
    const average = values.reduce((a, b) => a + b, 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const variance = values.reduce((sum, v) => sum + Math.pow(v - average, 2), 0) / values.length;

    // Calculate simple linear trend
    const n = values.length;
    const xMean = (n - 1) / 2;
    const yMean = average;
    
    let numerator = 0;
    let denominator = 0;
    for (let i = 0; i < n; i++) {
      numerator += (i - xMean) * (values[i] - yMean);
      denominator += Math.pow(i - xMean, 2);
    }
    
    const trendSlope = denominator !== 0 ? numerator / denominator : 0;
    
    // Determine trend direction
    const changePercent = ((values[values.length - 1] - values[0]) / values[0]) * 100;
    let trend: TrendDirection = 'stable';
    
    if (Math.abs(changePercent) < 5) {
      trend = 'stable';
    } else if (changePercent > 0) {
      trend = 'rising';
    } else {
      trend = 'falling';
    }

    // Determine velocity
    let velocity: TrendVelocity = 'none';
    if (Math.abs(changePercent) > 20) velocity = 'rapid';
    else if (Math.abs(changePercent) > 10) velocity = 'moderate';
    else if (Math.abs(changePercent) > 5) velocity = 'slow';

    return {
      metricType,
      dataPoints,
      trend,
      trendSlope,
      average,
      min,
      max,
      variance,
      changePercent,
      velocity,
      forecast: trend === 'stable' ? 'stable' : trend === 'rising' ? 'worsening' : 'improving',
      riskAlert: Math.abs(changePercent) > 20 ? 'warning' : 'normal',
    };
  } catch (error) {
    console.error('Failed to analyze lab trend:', error);
    return {
      metricType,
      dataPoints: [],
      trend: 'insufficient_data',
      trendSlope: 0,
      average: 0,
      min: 0,
      max: 0,
      variance: 0,
      changePercent: 0,
      velocity: 'none',
      forecast: 'unknown',
      riskAlert: 'normal',
    };
  }
}

export async function analyzeAllTrends(
  userId: string,
  metricTypes: string[],
  daysBack: number = 90
): Promise<Map<string, TrendAnalysis>> {
  const results = new Map<string, TrendAnalysis>();
  
  for (const metricType of metricTypes) {
    const analysis = await analyzeLabTrend(userId, metricType, daysBack);
    results.set(metricType, analysis);
  }

  return results;
}

export function getTrendIcon(trend: TrendDirection): string {
  switch (trend) {
    case 'rising': return '↑';
    case 'falling': return '↓';
    case 'stable': return '→';
    default: return '?';
  }
}

export function getTrendColor(trend: TrendDirection): string {
  switch (trend) {
    case 'rising': return 'text-orange-500';
    case 'falling': return 'text-blue-500';
    case 'stable': return 'text-green-500';
    default: return 'text-muted-foreground';
  }
}
