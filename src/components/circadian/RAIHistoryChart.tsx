import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart, ReferenceLine, Label } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Activity, MapPin, AlertCircle, Pill, Moon, Utensils, Dumbbell, Info, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useRAIHistory } from '@/hooks/useRAIHistory';
import { useCircadianAnnotations } from '@/hooks/useCircadianAnnotations';
import AddAnnotationDialog from './AddAnnotationDialog';

interface RAIHistoryChartProps {
  userId?: string;
}

const RAIHistoryChart: React.FC<RAIHistoryChartProps> = ({ userId }) => {
  const { historyData, isLoading } = useRAIHistory(userId);
  const { annotations, addAnnotation, deleteAnnotation } = useCircadianAnnotations(userId);
  const [showAnnotations, setShowAnnotations] = useState(true);

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'travel': return MapPin;
      case 'stress': return AlertCircle;
      case 'illness': return AlertCircle;
      case 'medication': return Pill;
      case 'sleep_disruption': return Moon;
      case 'diet_change': return Utensils;
      case 'exercise': return Dumbbell;
      default: return Info;
    }
  };

  const getEventColor = (severity?: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!historyData || historyData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>RAI Score History</CardTitle>
          <CardDescription>Track your Rhythm Alignment Index over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No historical data available yet.</p>
            <p className="text-sm mt-2">Complete more scans to see your RAI trends.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate trend
  const getTrend = () => {
    if (historyData.length < 2) return 'stable';
    const firstScore = historyData[0].raiScore;
    const lastScore = historyData[historyData.length - 1].raiScore;
    const change = lastScore - firstScore;
    
    if (change > 5) return 'improving';
    if (change < -5) return 'declining';
    return 'stable';
  };

  const trend = getTrend();
  const latestScore = historyData[historyData.length - 1]?.raiScore || 0;
  const previousScore = historyData[historyData.length - 2]?.raiScore || latestScore;
  const scoreChange = latestScore - previousScore;

  const TrendIcon = trend === 'improving' ? TrendingUp : trend === 'declining' ? TrendingDown : Minus;
  const trendColor = trend === 'improving' ? 'text-green-600' : trend === 'declining' ? 'text-red-600' : 'text-yellow-600';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between mb-2">
            <CardTitle className="flex items-center gap-2">
              RAI Score History
              <div className={`flex items-center gap-2 text-sm font-normal ${trendColor}`}>
                <TrendIcon className="h-4 w-4" />
                {trend === 'improving' ? 'Improving' : trend === 'declining' ? 'Declining' : 'Stable'}
              </div>
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={showAnnotations ? "default" : "outline"}
                onClick={() => setShowAnnotations(!showAnnotations)}
              >
                {showAnnotations ? 'Hide' : 'Show'} Events
              </Button>
              <AddAnnotationDialog onAdd={addAnnotation} />
            </div>
          </div>
          <CardDescription>
            Your Rhythm Alignment Index over time ({historyData.length} measurement{historyData.length !== 1 ? 's' : ''})
            {annotations.length > 0 && ` • ${annotations.length} event${annotations.length !== 1 ? 's' : ''} marked`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={historyData}>
              <defs>
                <linearGradient id="colorRAI" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis 
                domain={[0, 100]}
                tick={{ fontSize: 12 }}
                label={{ value: 'RAI Score (%)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              {showAnnotations && annotations.map((annotation) => {
                const annotationDate = new Date(annotation.event_date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                });
                return (
                  <ReferenceLine
                    key={annotation.id}
                    x={annotationDate}
                    stroke={annotation.severity === 'high' ? 'hsl(var(--destructive))' : annotation.severity === 'medium' ? 'hsl(var(--warning))' : 'hsl(var(--muted-foreground))'}
                    strokeDasharray="3 3"
                    strokeWidth={2}
                  >
                    <Label 
                      value={annotation.title} 
                      position="top" 
                      style={{ fontSize: 10, fill: 'hsl(var(--foreground))' }}
                    />
                  </ReferenceLine>
                );
              })}
              <Area 
                type="monotone" 
                dataKey="raiScore" 
                stroke="hsl(var(--primary))" 
                strokeWidth={2}
                fill="url(#colorRAI)"
                name="RAI Score (%)"
              />
            </AreaChart>
          </ResponsiveContainer>

          {showAnnotations && annotations.length > 0 && (
            <div className="mt-6 space-y-3">
              <h4 className="text-sm font-semibold">Event Annotations</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {annotations.map((annotation) => {
                  const Icon = getEventIcon(annotation.event_type);
                  return (
                    <div
                      key={annotation.id}
                      className="flex items-start gap-3 p-3 rounded-lg border bg-card text-card-foreground"
                    >
                      <Icon className="h-4 w-4 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-medium">{annotation.title}</p>
                          <Badge variant={getEventColor(annotation.severity)} className="text-xs">
                            {annotation.event_type.replace('_', ' ')}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(annotation.event_date).toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </p>
                        {annotation.description && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {annotation.description}
                          </p>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteAnnotation(annotation.id)}
                        className="h-6 w-6 p-0"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Current Score</CardDescription>
            <CardTitle className="text-3xl">
              {latestScore.toFixed(1)}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`flex items-center gap-1 text-sm ${scoreChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {scoreChange >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              {Math.abs(scoreChange).toFixed(1)}% from last measurement
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Average Score</CardDescription>
            <CardTitle className="text-3xl">
              {(historyData.reduce((sum, d) => sum + d.raiScore, 0) / historyData.length).toFixed(1)}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Based on {historyData.length} measurement{historyData.length !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Best Score</CardDescription>
            <CardTitle className="text-3xl">
              {Math.max(...historyData.map(d => d.raiScore)).toFixed(1)}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Your peak rhythm alignment
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>RAI Drift Over Time</CardTitle>
          <CardDescription>
            Monitor rhythm stability (lower drift indicates better stability)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={historyData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                label={{ value: 'Drift (%)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              <Line 
                type="monotone" 
                dataKey="raiDrift" 
                stroke="hsl(var(--destructive))" 
                strokeWidth={2}
                name="RAI Drift (%)"
                dot={{ fill: 'hsl(var(--destructive))' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};

export default RAIHistoryChart;
