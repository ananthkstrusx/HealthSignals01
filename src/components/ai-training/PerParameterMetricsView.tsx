import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Activity, Heart, TrendingUp, Award } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { PerParameterMetricsService, ParameterTrend } from '@/services/perParameterMetricsService';
import { useAuth } from '@/contexts/AuthContext';

export const PerParameterMetricsView: React.FC = () => {
  const { user } = useAuth();
  const [vitalTrends, setVitalTrends] = useState<ParameterTrend[]>([]);
  const [biomarkerTrends, setBiomarkerTrends] = useState<ParameterTrend[]>([]);
  const [topImproving, setTopImproving] = useState<ParameterTrend[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      loadMetrics();
    }
  }, [user?.id]);

  const loadMetrics = async () => {
    if (!user?.id) return;
    
    try {
      const trends = await PerParameterMetricsService.getParameterTrends(user.id);
      const vitals = trends.filter(t => t.category === 'vital');
      const biomarkers = trends.filter(t => t.category === 'biomarker');
      const top = await PerParameterMetricsService.getTopImprovingParameters(user.id, 5);

      setVitalTrends(vitals);
      setBiomarkerTrends(biomarkers);
      setTopImproving(top);
    } catch (error) {
      console.error('Error loading parameter metrics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatParameterName = (param: string) => {
    return param
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const renderParameterCard = (trend: ParameterTrend) => (
    <Card key={trend.parameter} className="border-l-4 border-l-blue-500">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center justify-between">
          <span>{formatParameterName(trend.parameter)}</span>
          <Badge variant={trend.improvement.accuracy > 5 ? 'default' : 'secondary'}>
            {trend.category === 'vital' ? <Heart className="h-3 w-3 mr-1" /> : <Activity className="h-3 w-3 mr-1" />}
            {trend.category}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="text-center p-2 bg-blue-50 rounded">
            <div className="text-xs text-muted-foreground">Accuracy</div>
            <div className="text-lg font-bold text-blue-600">{trend.current.accuracy.toFixed(1)}%</div>
            <div className="text-xs text-green-600">
              +{trend.improvement.accuracy.toFixed(1)}%
            </div>
          </div>
          <div className="text-center p-2 bg-green-50 rounded">
            <div className="text-xs text-muted-foreground">Sensitivity</div>
            <div className="text-lg font-bold text-green-600">{trend.current.sensitivity.toFixed(1)}%</div>
            <div className="text-xs text-green-600">
              +{trend.improvement.sensitivity.toFixed(1)}%
            </div>
          </div>
          <div className="text-center p-2 bg-purple-50 rounded">
            <div className="text-xs text-muted-foreground">Specificity</div>
            <div className="text-lg font-bold text-purple-600">{trend.current.specificity.toFixed(1)}%</div>
            <div className="text-xs text-green-600">
              +{trend.improvement.specificity.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Mini Trend Chart */}
        {trend.sessions.length > 1 && (
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend.sessions}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="session" tick={{ fontSize: 10 }} />
                <YAxis domain={[70, 100]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line type="monotone" dataKey="accuracy" stroke="#3b82f6" strokeWidth={1.5} dot={false} />
                <Line type="monotone" dataKey="sensitivity" stroke="#22c55e" strokeWidth={1.5} dot={false} />
                <Line type="monotone" dataKey="specificity" stroke="#a855f7" strokeWidth={1.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="text-xs text-muted-foreground">
          {trend.sessions.length} training session{trend.sessions.length > 1 ? 's' : ''}
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Improving Parameters */}
      {topImproving.length > 0 && (
        <Card className="border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-600" />
              Top Improving Parameters
            </CardTitle>
            <CardDescription>Parameters showing the most improvement through ML training</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topImproving.map((trend, idx) => (
                <div key={trend.parameter} className="flex items-center justify-between p-3 bg-white rounded-lg border">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700 font-bold">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="font-medium">{formatParameterName(trend.parameter)}</div>
                      <div className="text-xs text-muted-foreground">{trend.category}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-green-600">
                      +{(trend.improvement.accuracy + trend.improvement.sensitivity + trend.improvement.specificity).toFixed(1)}%
                    </div>
                    <div className="text-xs text-muted-foreground">Total improvement</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detailed Metrics by Category */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Per-Parameter Performance Tracking
          </CardTitle>
          <CardDescription>
            Individual accuracy, sensitivity, and specificity metrics for each vital and biomarker
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="vitals" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="vitals">
                Vitals ({vitalTrends.length})
              </TabsTrigger>
              <TabsTrigger value="biomarkers">
                Biomarkers ({biomarkerTrends.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="vitals" className="mt-6">
              {vitalTrends.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {vitalTrends.map(renderParameterCard)}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No vital metrics available yet. Complete training sessions to see per-parameter tracking.
                </div>
              )}
            </TabsContent>

            <TabsContent value="biomarkers" className="mt-6">
              {biomarkerTrends.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {biomarkerTrends.map(renderParameterCard)}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No biomarker metrics available yet. Complete training sessions to see per-parameter tracking.
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
