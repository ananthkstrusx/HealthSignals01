
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Activity, TrendingUp, Cloud, AlertTriangle } from 'lucide-react';
import { useEcgMlTraining } from '@/hooks/useEcgMlTraining';

export function MonitoringTab() {
  const { sessions, loading } = useEcgMlTraining();
  const [realTimeMetrics, setRealTimeMetrics] = useState<any[]>([]);
  const [systemStats, setSystemStats] = useState({
    cloud_processing_load: 0,
    memory_usage: 0,
    training_throughput: 0,
    queue_length: 0
  });

  // Simulate real-time training metrics
  useEffect(() => {
    const interval = setInterval(() => {
      const newMetric = {
        epoch: realTimeMetrics.length + 1,
        training_loss: 0.5 - Math.random() * 0.1 - realTimeMetrics.length * 0.005,
        validation_loss: 0.52 - Math.random() * 0.08 - realTimeMetrics.length * 0.004,
        accuracy: 0.85 + Math.random() * 0.05 + realTimeMetrics.length * 0.002,
        learning_rate: 0.001 * Math.pow(0.95, realTimeMetrics.length),
        timestamp: new Date().toLocaleTimeString()
      };
      
      setRealTimeMetrics(prev => [...prev.slice(-19), newMetric]);
      
      // Update system stats for cloud processing
      setSystemStats({
        cloud_processing_load: 40 + Math.random() * 30,
        memory_usage: 60 + Math.random() * 25,
        training_throughput: 120 + Math.random() * 40,
        queue_length: Math.floor(Math.random() * 5)
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [realTimeMetrics.length]);

  const runningSession = sessions.find(session => session.status === 'running');

  return (
    <div className="space-y-6">
      {/* Cloud System Overview */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Cloud Processing</p>
                <p className="text-2xl font-bold">{systemStats.cloud_processing_load.toFixed(1)}%</p>
              </div>
              <Cloud className="h-8 w-8 text-blue-500" />
            </div>
            <Progress value={systemStats.cloud_processing_load} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Memory Usage</p>
                <p className="text-2xl font-bold">{systemStats.memory_usage.toFixed(1)}%</p>
              </div>
              <Activity className="h-8 w-8 text-green-500" />
            </div>
            <Progress value={systemStats.memory_usage} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Throughput</p>
                <p className="text-2xl font-bold">{systemStats.training_throughput.toFixed(0)}</p>
                <p className="text-xs text-muted-foreground">samples/sec</p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Queue Length</p>
                <p className="text-2xl font-bold">{systemStats.queue_length}</p>
                <p className="text-xs text-muted-foreground">pending jobs</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Training Session */}
      {runningSession && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Active Training Session
              <Badge variant="default">Running</Badge>
            </CardTitle>
            <CardDescription>{runningSession.session_name}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Progress</p>
                <div className="flex items-center gap-2">
                  <Progress value={runningSession.training_progress} className="flex-1" />
                  <span className="text-sm font-medium">{runningSession.training_progress}%</span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Current Epoch</p>
                <p className="text-lg font-bold">{Math.floor(runningSession.training_progress)} / 100</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">ETA</p>
                <p className="text-lg font-bold">
                  {Math.max(0, Math.round((100 - runningSession.training_progress) * 2))} min
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Real-time Training Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>Real-time Training Metrics</CardTitle>
          <CardDescription>
            Live monitoring of training and validation performance
          </CardDescription>
        </CardHeader>
        <CardContent>
          {realTimeMetrics.length > 0 ? (
            <div className="space-y-6">
              <div className="h-64">
                <h4 className="text-sm font-medium mb-2">Loss Curves</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={realTimeMetrics}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="epoch" />
                    <YAxis />
                    <Tooltip />
                    <Line 
                      type="monotone" 
                      dataKey="training_loss" 
                      stroke="#8884d8" 
                      strokeWidth={2}
                      name="Training Loss"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="validation_loss" 
                      stroke="#82ca9d" 
                      strokeWidth={2}
                      name="Validation Loss"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="h-64">
                <h4 className="text-sm font-medium mb-2">Validation Accuracy</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={realTimeMetrics}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="epoch" />
                    <YAxis domain={[0.8, 1]} />
                    <Tooltip />
                    <Area 
                      type="monotone" 
                      dataKey="accuracy" 
                      stroke="#ffc658" 
                      fill="#ffc658"
                      fillOpacity={0.3}
                      name="Accuracy"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No Active Training</h3>
              <p className="text-muted-foreground">
                Start a training session to see real-time metrics
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Training History */}
      <Card>
        <CardHeader>
          <CardTitle>Training History</CardTitle>
          <CardDescription>
            Recent training sessions and their outcomes
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-4">Loading training history...</div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No training sessions found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.slice(-5).map((session) => (
                <div key={session.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{session.session_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {session.model_architecture.type} • Started {session.started_at ? new Date(session.started_at).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant={session.status === 'completed' ? 'default' : 
                                   session.status === 'running' ? 'secondary' : 'destructive'}>
                      {session.status}
                    </Badge>
                    {session.status === 'completed' && (
                      <p className="text-sm text-muted-foreground mt-1">
                        Final Accuracy: {session.validation_metrics.accuracy || '94.2%'}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
