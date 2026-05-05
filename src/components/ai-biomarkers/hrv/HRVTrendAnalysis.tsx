import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { TrendingUp, TrendingDown, Calendar, Target } from 'lucide-react';
import { ForecuraHRVService as HRVService } from '@/services/hrv/forecuraHRVService';

interface HRVTrendAnalysisProps {
  userId: string;
  analyses: any[];
}

const HRVTrendAnalysis: React.FC<HRVTrendAnalysisProps> = ({ userId, analyses }) => {
  const [timeRange, setTimeRange] = useState('30');
  const [trendData, setTrendData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (userId) {
      fetchTrendData();
    }
  }, [userId, timeRange]);

  const fetchTrendData = async () => {
    setIsLoading(true);
    try {
      const data = await HRVService.getHRVTrendData(userId, parseInt(timeRange));
      
      // Transform data for charts
      const chartData = data.map(analysis => ({
        date: new Date(analysis.scanDate).toLocaleDateString(),
        sdnn: analysis.metrics.sdnn,
        rmssd: analysis.metrics.rmssd,
        pnn50: analysis.metrics.pnn50,
        lfHfRatio: analysis.metrics.lfHfRatio || 0,
        confidenceScore: Math.round(analysis.confidenceScore * 100),
        signalQuality: Math.round(analysis.signalQuality * 100)
      }));
      
      setTrendData(chartData);
    } catch (error) {
      console.error('Error fetching trend data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateTrend = (metric: string) => {
    if (trendData.length < 2) return { direction: 'stable', percentage: 0 };
    
    const latest = trendData[trendData.length - 1][metric];
    const previous = trendData[trendData.length - 2][metric];
    
    if (!latest || !previous) return { direction: 'stable', percentage: 0 };
    
    const change = ((latest - previous) / previous) * 100;
    
    return {
      direction: change > 5 ? 'up' : change < -5 ? 'down' : 'stable',
      percentage: Math.abs(Math.round(change))
    };
  };

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Target className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTrendColor = (direction: string) => {
    switch (direction) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (trendData.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No trend data available for the selected time period</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Time Range Selector */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-lg">HRV Trend Analysis</CardTitle>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 Days</SelectItem>
              <SelectItem value="30">30 Days</SelectItem>
              <SelectItem value="90">90 Days</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
      </Card>

      {/* Trend Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { key: 'sdnn', label: 'SDNN Trend', unit: 'ms' },
          { key: 'rmssd', label: 'RMSSD Trend', unit: 'ms' },
          { key: 'pnn50', label: 'pNN50 Trend', unit: '%' },
          { key: 'lfHfRatio', label: 'LF/HF Ratio Trend', unit: '' }
        ].map(metric => {
          const trend = calculateTrend(metric.key);
          return (
            <Card key={metric.key}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{metric.label}</CardTitle>
                {getTrendIcon(trend.direction)}
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {trendData[trendData.length - 1]?.[metric.key]?.toFixed(1) || 'N/A'}
                  {metric.unit && ` ${metric.unit}`}
                </div>
                <p className={`text-xs ${getTrendColor(trend.direction)} mt-1`}>
                  {trend.direction === 'stable' ? 'Stable' : 
                   `${trend.percentage}% ${trend.direction === 'up' ? 'increase' : 'decrease'}`}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* SDNN & RMSSD Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Key HRV Metrics Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="sdnn" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  name="SDNN (ms)"
                />
                <Line 
                  type="monotone" 
                  dataKey="rmssd" 
                  stroke="hsl(var(--destructive))" 
                  strokeWidth={2}
                  name="RMSSD (ms)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* LF/HF Ratio Trend Chart */}
      {trendData.some(d => d.lfHfRatio) && (
        <Card>
          <CardHeader>
            <CardTitle>Autonomic Balance (LF/HF Ratio)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area 
                    type="monotone" 
                    dataKey="lfHfRatio" 
                    stroke="hsl(var(--accent))" 
                    fill="hsl(var(--accent))"
                    fillOpacity={0.3}
                    name="LF/HF Ratio"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
              <div className="text-center">
                <Badge variant="outline">Sympathetic Dominance</Badge>
                <p className="text-xs text-muted-foreground mt-1">&gt; 2.0</p>
              </div>
              <div className="text-center">
                <Badge variant="default">Balanced</Badge>
                <p className="text-xs text-muted-foreground mt-1">0.5 - 2.0</p>
              </div>
              <div className="text-center">
                <Badge variant="secondary">Parasympathetic Dominance</Badge>
                <p className="text-xs text-muted-foreground mt-1">&lt; 0.5</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Signal Quality Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Data Quality Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="signalQuality" 
                  stroke="hsl(var(--success))" 
                  fill="hsl(var(--success))"
                  fillOpacity={0.3}
                  name="Signal Quality (%)"
                />
                <Area 
                  type="monotone" 
                  dataKey="confidenceScore" 
                  stroke="hsl(var(--warning))" 
                  fill="hsl(var(--warning))"
                  fillOpacity={0.3}
                  name="Confidence Score (%)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default HRVTrendAnalysis;