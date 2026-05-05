import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  TrendingUp, 
  TrendingDown,
  Activity,
  Calendar,
  BarChart3,
  Download
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

type TimeRange = '7d' | '30d' | '90d' | '1y';
type MetricType = 'health_score' | 'heart_rate' | 'blood_pressure' | 'hrv' | 'biomarkers';

interface TrendData {
  date: string;
  healthScore: number;
  heartRate: number;
  systolic: number;
  diastolic: number;
  hrv: number;
  hba1c: number;
  cholesterol: number;
}

export const TrendAnalysisPanel: React.FC = () => {
  const [selectedTimeRange, setSelectedTimeRange] = useState<TimeRange>('30d');
  const [selectedMetric, setSelectedMetric] = useState<MetricType>('health_score');

  // Mock trend data
  const mockData: TrendData[] = [
    { date: '2024-01-01', healthScore: 75, heartRate: 72, systolic: 125, diastolic: 80, hrv: 42, hba1c: 7.5, cholesterol: 200 },
    { date: '2024-01-08', healthScore: 77, heartRate: 71, systolic: 123, diastolic: 79, hrv: 44, hba1c: 7.4, cholesterol: 198 },
    { date: '2024-01-15', healthScore: 74, heartRate: 74, systolic: 128, diastolic: 82, hrv: 40, hba1c: 7.6, cholesterol: 202 },
    { date: '2024-01-22', healthScore: 78, heartRate: 70, systolic: 122, diastolic: 78, hrv: 45, hba1c: 7.3, cholesterol: 195 },
    { date: '2024-01-29', healthScore: 80, heartRate: 69, systolic: 120, diastolic: 77, hrv: 47, hba1c: 7.2, cholesterol: 192 },
    { date: '2024-02-05', healthScore: 78, heartRate: 71, systolic: 124, diastolic: 79, hrv: 43, hba1c: 7.3, cholesterol: 194 },
    { date: '2024-02-12', healthScore: 82, heartRate: 68, systolic: 118, diastolic: 76, hrv: 49, hba1c: 7.0, cholesterol: 188 },
  ];

  const getMetricConfig = (metric: MetricType) => {
    switch (metric) {
      case 'health_score':
        return {
          dataKey: 'healthScore',
          name: 'Health Score',
          color: '#8b5cf6',
          unit: '',
          range: [0, 100]
        };
      case 'heart_rate':
        return {
          dataKey: 'heartRate',
          name: 'Heart Rate',
          color: '#ef4444',
          unit: 'bpm',
          range: [50, 100]
        };
      case 'blood_pressure':
        return {
          name: 'Blood Pressure',
          dataKeys: ['systolic', 'diastolic'],
          names: ['Systolic', 'Diastolic'],
          colors: ['#3b82f6', '#06b6d4'],
          unit: 'mmHg',
          range: [60, 150]
        };
      case 'hrv':
        return {
          dataKey: 'hrv',
          name: 'HRV (SDNN)',
          color: '#10b981',
          unit: 'ms',
          range: [20, 60]
        };
      case 'biomarkers':
        return {
          name: 'Biomarkers',
          dataKeys: ['hba1c', 'cholesterol'],
          names: ['HbA1c (%)', 'Cholesterol (mg/dL)'],
          colors: ['#f59e0b', '#8b5cf6'],
          unit: '',
          range: [0, 250]
        };
      default:
        return {
          dataKey: 'healthScore',
          name: 'Health Score',
          color: '#8b5cf6',
          unit: '',
          range: [0, 100]
        };
    }
  };

  const calculateTrend = (data: TrendData[], metric: MetricType) => {
    if (data.length < 2) return { direction: 'stable', percentage: 0 };
    
    const config = getMetricConfig(metric);
    const firstValue = data[0][config.dataKey as keyof TrendData] as number;
    const lastValue = data[data.length - 1][config.dataKey as keyof TrendData] as number;
    
    const percentage = ((lastValue - firstValue) / firstValue) * 100;
    const direction = percentage > 5 ? 'up' : percentage < -5 ? 'down' : 'stable';
    
    return { direction, percentage: Math.abs(percentage) };
  };

  const trend = calculateTrend(mockData, selectedMetric);
  const config = getMetricConfig(selectedMetric);

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Activity className="h-4 w-4 text-blue-500" />;
    }
  };

  const getTrendColor = (direction: string) => {
    switch (direction) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-blue-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-united-navy dark:text-united-gold" />
            Cardiovascular Trend Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="space-y-1">
                <label className="text-sm font-medium">Metric</label>
                <Select value={selectedMetric} onValueChange={(value: MetricType) => setSelectedMetric(value)}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="health_score">Health Score</SelectItem>
                    <SelectItem value="heart_rate">Heart Rate</SelectItem>
                    <SelectItem value="blood_pressure">Blood Pressure</SelectItem>
                    <SelectItem value="hrv">Heart Rate Variability</SelectItem>
                    <SelectItem value="biomarkers">Biomarkers</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-1">
                <label className="text-sm font-medium">Time Range</label>
                <Select value={selectedTimeRange} onValueChange={(value: TimeRange) => setSelectedTimeRange(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7d">7 Days</SelectItem>
                    <SelectItem value="30d">30 Days</SelectItem>
                    <SelectItem value="90d">90 Days</SelectItem>
                    <SelectItem value="1y">1 Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <Button variant="outline" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Export Data
            </Button>
          </div>

          {/* Trend Summary */}
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-3">
              {getTrendIcon(trend.direction)}
              <div>
                <div className="font-medium">
                  {config.name} Trend
                </div>
                <div className="text-sm text-muted-foreground">
                  Last {selectedTimeRange}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className={`text-lg font-bold ${getTrendColor(trend.direction)}`}>
                {trend.direction === 'up' ? '+' : trend.direction === 'down' ? '-' : ''}
                {trend.percentage.toFixed(1)}%
              </div>
              <div className="text-sm text-muted-foreground capitalize">
                {trend.direction}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{config.name} Over Time</span>
            <Badge variant="outline">{selectedTimeRange}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              {selectedMetric === 'blood_pressure' || selectedMetric === 'biomarkers' ? (
                <LineChart data={mockData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    className="text-xs"
                  />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    labelFormatter={(value) => new Date(value).toLocaleDateString()}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px'
                    }}
                  />
                  {config.dataKeys?.map((dataKey, index) => (
                    <Line 
                      key={dataKey}
                      type="monotone" 
                      dataKey={dataKey} 
                      stroke={config.colors?.[index]} 
                      strokeWidth={2}
                      name={config.names?.[index]}
                      dot={{ fill: config.colors?.[index], strokeWidth: 2, r: 4 }}
                    />
                  ))}
                </LineChart>
              ) : (
                <AreaChart data={mockData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    className="text-xs"
                  />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    labelFormatter={(value) => new Date(value).toLocaleDateString()}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey={config.dataKey} 
                    stroke={config.color} 
                    fill={config.color}
                    fillOpacity={0.2}
                    strokeWidth={2}
                    name={config.name}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Trend Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Analysis Summary</h4>
              <p className="text-sm text-blue-800">
                Your {config.name.toLowerCase()} has shown a{' '}
                <span className="font-medium">
                  {trend.percentage.toFixed(1)}% {trend.direction === 'up' ? 'improvement' : trend.direction === 'down' ? 'decline' : 'stable trend'}
                </span>{' '}
                over the past {selectedTimeRange}. This indicates{' '}
                {trend.direction === 'up' ? 'positive cardiovascular health progress' : 
                 trend.direction === 'down' ? 'potential areas for attention' : 
                 'consistent cardiovascular health maintenance'}.
              </p>
            </div>

            {selectedMetric === 'health_score' && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <h4 className="font-medium text-green-900 mb-2">Recommendations</h4>
                <ul className="text-sm text-green-800 space-y-1">
                  <li>• Continue current lifestyle and medication regimen</li>
                  <li>• Monitor blood pressure and glucose levels regularly</li>
                  <li>• Maintain regular exercise and healthy diet</li>
                  <li>• Schedule follow-up assessment in 30 days</li>
                </ul>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};