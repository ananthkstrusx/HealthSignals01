import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, Activity } from 'lucide-react';

interface MetricsData {
  session: string;
  accuracy: number;
  sensitivity: number;
  specificity: number;
  timestamp: string;
}

export const TrainingMetricsChart: React.FC = () => {
  const [metricsData, setMetricsData] = useState<MetricsData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
    
    // Real-time subscription
    const channel = supabase
      .channel('training-metrics-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ai_training_logs'
        },
        () => {
          fetchMetrics();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchMetrics = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_training_logs')
        .select('*')
        .eq('status', 'completed')
        .eq('training_type', 'ml_biomarker')
        .not('metrics', 'is', null)
        .order('created_at', { ascending: true })
        .limit(20);

      if (error) throw error;

      const formatted = data?.map((log, index) => {
        const metrics = log.metrics as any;
        return {
          session: `T${index + 1}`,
          accuracy: (metrics?.accuracy || 0) * 100,
          sensitivity: (metrics?.recall || metrics?.sensitivity || 0) * 100,
          specificity: (metrics?.specificity || 0) * 100,
          timestamp: new Date(log.created_at).toLocaleString()
        };
      }) || [];

      setMetricsData(formatted);
    } catch (error) {
      console.error('Error fetching metrics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getLatestMetrics = () => {
    if (metricsData.length === 0) return null;
    const latest = metricsData[metricsData.length - 1];
    return {
      accuracy: latest.accuracy.toFixed(1),
      sensitivity: latest.sensitivity.toFixed(1),
      specificity: latest.specificity.toFixed(1)
    };
  };

  const getImprovement = () => {
    if (metricsData.length < 2) return null;
    const first = metricsData[0];
    const latest = metricsData[metricsData.length - 1];
    return {
      accuracy: (latest.accuracy - first.accuracy).toFixed(1),
      sensitivity: (latest.sensitivity - first.sensitivity).toFixed(1),
      specificity: (latest.specificity - first.specificity).toFixed(1)
    };
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Training Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (metricsData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Training Performance Metrics
          </CardTitle>
          <CardDescription>Track accuracy, sensitivity, and specificity improvements</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            No completed training sessions with metrics yet. Complete training sessions to see performance trends.
          </div>
        </CardContent>
      </Card>
    );
  }

  const latest = getLatestMetrics();
  const improvement = getImprovement();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Training Performance Metrics
        </CardTitle>
        <CardDescription>
          Tracking model performance across {metricsData.length} training session{metricsData.length > 1 ? 's' : ''}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Latest Metrics Summary */}
        {latest && (
          <div className="grid grid-cols-3 gap-4">
            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Accuracy</span>
                <Activity className="h-4 w-4 text-blue-500" />
              </div>
              <div className="text-2xl font-bold">{latest.accuracy}%</div>
              {improvement && (
                <div className={`text-xs mt-1 ${parseFloat(improvement.accuracy) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {parseFloat(improvement.accuracy) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(improvement.accuracy))}% from start
                </div>
              )}
            </div>

            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Sensitivity</span>
                <Activity className="h-4 w-4 text-green-500" />
              </div>
              <div className="text-2xl font-bold">{latest.sensitivity}%</div>
              {improvement && (
                <div className={`text-xs mt-1 ${parseFloat(improvement.sensitivity) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {parseFloat(improvement.sensitivity) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(improvement.sensitivity))}% from start
                </div>
              )}
            </div>

            <div className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Specificity</span>
                <Activity className="h-4 w-4 text-purple-500" />
              </div>
              <div className="text-2xl font-bold">{latest.specificity}%</div>
              {improvement && (
                <div className={`text-xs mt-1 ${parseFloat(improvement.specificity) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {parseFloat(improvement.specificity) >= 0 ? '↑' : '↓'} {Math.abs(parseFloat(improvement.specificity))}% from start
                </div>
              )}
            </div>
          </div>
        )}

        {/* Performance Trend Chart */}
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={metricsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="session" 
                label={{ value: 'Training Session', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                label={{ value: 'Percentage (%)', angle: -90, position: 'insideLeft' }}
                domain={[0, 100]}
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border rounded-lg p-3 shadow-lg">
                        <p className="font-medium mb-2">{payload[0].payload.timestamp}</p>
                        {payload.map((entry, index) => (
                          <p key={index} style={{ color: entry.color }}>
                            {entry.name}: {Number(entry.value).toFixed(1)}%
                          </p>
                        ))}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="accuracy" 
                stroke="#3b82f6" 
                name="Accuracy"
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line 
                type="monotone" 
                dataKey="sensitivity" 
                stroke="#22c55e" 
                name="Sensitivity (Recall)"
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line 
                type="monotone" 
                dataKey="specificity" 
                stroke="#a855f7" 
                name="Specificity"
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="text-xs text-muted-foreground text-center">
          Chart shows performance metrics across completed training sessions. 
          Sensitivity (Recall) measures true positive rate, while Specificity measures true negative rate.
        </div>
      </CardContent>
    </Card>
  );
};
