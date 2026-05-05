/**
 * HRV Dashboard Widget
 * Displays HRV metrics with color coding and trend visualization
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Activity, Heart, Info, TrendingDown, TrendingUp } from 'lucide-react';
import { HRVAnalysisResult } from './types';

interface HRVWidgetProps {
  hrvData: HRVAnalysisResult;
  trendData?: HRVAnalysisResult[];
  showExportOption?: boolean;
}

const getStatusColor = (status: string) => {
  if (status.includes('Excellent') || status.includes('Strong')) {
    return 'bg-green-100 text-green-800 border-green-300';
  }
  if (status.includes('Low') || status.includes('Reduced')) {
    return 'bg-red-100 text-red-800 border-red-300';
  }
  if (status.includes('Stress') || status.includes('Dominance')) {
    return 'bg-orange-100 text-orange-800 border-orange-300';
  }
  return 'bg-blue-100 text-blue-800 border-blue-300';
};

const MetricCard: React.FC<{
  title: string;
  value: number;
  unit: string;
  status: string;
  description: string;
  percentile?: number;
  ageGroup?: string;
}> = ({ title, value, unit, status, description, percentile, ageGroup }) => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="bg-white p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-gray-700">{title}</h4>
            <Info className="h-4 w-4 text-gray-400" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-1">
            {value.toFixed(1)} <span className="text-sm font-normal text-gray-500">{unit}</span>
          </div>
          <Badge variant="outline" className={`text-xs ${getStatusColor(status)}`}>
            {status}
          </Badge>
          {percentile && ageGroup && (
            <div className="text-xs text-gray-500 mt-1">
              {percentile}th percentile (age {ageGroup})
            </div>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <div className="max-w-xs">
          <p className="font-medium">{title}</p>
          <p className="text-sm text-gray-600">{description}</p>
          {percentile && (
            <p className="text-sm text-gray-500 mt-1">
              Your score is in the {percentile}th percentile for your age group
            </p>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

const MiniTrendChart: React.FC<{ data: number[]; color: string }> = ({ data, color }) => {
  if (!data || data.length < 2) return null;
  
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 100 - ((value - min) / range) * 100;
    return `${x},${y}`;
  }).join(' ');
  
  const trend = data[data.length - 1] > data[0] ? 'up' : 'down';
  
  return (
    <div className="flex items-center gap-2">
      <svg width="60" height="20" className="overflow-visible">
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          className="drop-shadow-sm"
        />
      </svg>
      {trend === 'up' ? (
        <TrendingUp className="h-4 w-4 text-green-600" />
      ) : (
        <TrendingDown className="h-4 w-4 text-red-600" />
      )}
    </div>
  );
};

export const HRVWidget: React.FC<HRVWidgetProps> = ({ 
  hrvData, 
  trendData, 
  showExportOption = false 
}) => {
  const { metrics, classification, confidenceScore, patientSummary } = hrvData;
  
  // Calculate trend data for mini charts
  const sdnnTrend = trendData?.map(d => d.metrics.sdnn) || [];
  const rmssdTrend = trendData?.map(d => d.metrics.rmssd) || [];
  const lfHfTrend = trendData?.map(d => d.metrics.lfHfRatio || 1) || [];
  
  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-red-500" />
            Heart Rate Variability (HRV)
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              Confidence: {(confidenceScore * 100).toFixed(0)}%
            </Badge>
            {showExportOption && (
              <button className="text-sm text-blue-600 hover:text-blue-800">
                Export PDF
              </button>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <MetricCard
            title="SDNN"
            value={metrics.sdnn}
            unit="ms"
            status={classification.sdnnStatus}
            description="Standard deviation of RR intervals. Reflects overall HRV and autonomic balance."
            percentile={classification.ageAdjustedPercentile}
            ageGroup={classification.ageGroup}
          />
          
          <MetricCard
            title="RMSSD"
            value={metrics.rmssd}
            unit="ms"
            status={classification.rmssdStatus}
            description="Root mean square of successive RR differences. Indicates parasympathetic activity."
            percentile={classification.ageAdjustedPercentile}
            ageGroup={classification.ageGroup}
          />
          
          <MetricCard
            title="LF/HF Ratio"
            value={metrics.lfHfRatio || 1.0}
            unit=""
            status={classification.lfHfStatus}
            description="Low to High frequency ratio. Shows sympathetic vs parasympathetic balance."
          />
        </div>
        
        {/* Trend Charts */}
        {trendData && trendData.length > 1 && (
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3">7-Day Trends</h4>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">SDNN</span>
                <MiniTrendChart data={sdnnTrend} color="#ef4444" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">RMSSD</span>
                <MiniTrendChart data={rmssdTrend} color="#10b981" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">LF/HF</span>
                <MiniTrendChart data={lfHfTrend} color="#3b82f6" />
              </div>
            </div>
          </div>
        )}
        
        {/* Overall Status */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center gap-3 mb-2">
            <Activity className="h-5 w-5 text-blue-600" />
            <h4 className="font-medium text-blue-900">
              HRV Status: {classification.overallStatus}
            </h4>
            <Badge 
              variant="outline" 
              className={getStatusColor(classification.overallStatus)}
            >
              {classification.overallStatus}
            </Badge>
          </div>
          <p className="text-sm text-blue-800">{patientSummary}</p>
        </div>
        
        {/* Additional Metrics */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="bg-white p-3 rounded border">
            <div className="text-gray-600">pNN50</div>
            <div className="text-lg font-medium text-gray-900">
              {metrics.pnn50.toFixed(1)}%
            </div>
          </div>
          <div className="bg-white p-3 rounded border">
            <div className="text-gray-600">Signal Quality</div>
            <div className="text-lg font-medium text-gray-900">
              {(hrvData.signalQuality * 100).toFixed(0)}%
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};