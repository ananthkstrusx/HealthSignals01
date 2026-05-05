import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { TrendingUp, TrendingDown, Minus, AlertTriangle } from 'lucide-react';
import { SymptomTrendsService, SymptomTrend } from '@/services/ai-symptoms';
import { useAuth } from '@/contexts/AuthContext';

const SymptomTrendsChart: React.FC = () => {
  const { user } = useAuth();

  const { data: trends = [], isLoading } = useQuery({
    queryKey: ['symptom-trends', user?.id],
    queryFn: () => SymptomTrendsService.getSymptomTrends(user!.id),
    enabled: !!user,
  });

  const { data: insights = [] } = useQuery({
    queryKey: ['symptom-insights', user?.id],
    queryFn: () => SymptomTrendsService.getSymptomInsights(user!.id),
    enabled: !!user,
  });

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingDown className="h-4 w-4 text-green-500" />;
      case 'worsening': return <TrendingUp className="h-4 w-4 text-red-500" />;
      default: return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving': return 'text-green-600';
      case 'worsening': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const frequencyChartData = trends.slice(0, 5).map(trend => ({
    name: trend.symptom_name.length > 15 
      ? trend.symptom_name.substring(0, 15) + '...' 
      : trend.symptom_name,
    occurrences: trend.total_occurrences,
    severity: trend.average_severity,
  }));

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            Loading symptom trends...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (trends.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Symptom Trends</CardTitle>
          <CardDescription>Track patterns in your symptoms over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No symptom data available yet.</p>
            <p className="text-sm">Start by using the symptom checker to build your health profile.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Symptom Frequency Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Most Frequent Symptoms</CardTitle>
          <CardDescription>Your top reported symptoms and their frequency</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={frequencyChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip 
                formatter={(value, name) => [
                  name === 'occurrences' ? `${value} times` : `${value}/10`,
                  name === 'occurrences' ? 'Frequency' : 'Avg Severity'
                ]}
              />
              <Bar dataKey="occurrences" fill="#3b82f6" name="occurrences" />
              <Bar dataKey="severity" fill="#ef4444" name="severity" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Trend Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Symptom Trend Analysis</CardTitle>
          <CardDescription>How your symptoms are changing over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {trends.slice(0, 8).map((trend) => (
              <div key={trend.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  {getTrendIcon(trend.severity_trend)}
                  <div>
                    <div className="font-medium">{trend.symptom_name}</div>
                    <div className="text-sm text-muted-foreground">
                      {trend.total_occurrences} occurrences • Avg severity: {trend.average_severity.toFixed(1)}/10
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="outline" className={getTrendColor(trend.severity_trend)}>
                    {trend.severity_trend}
                  </Badge>
                  <div className="text-xs text-muted-foreground mt-1">
                    {new Date(trend.last_occurrence).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AI Insights */}
      {insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>AI Health Insights</CardTitle>
            <CardDescription>Personalized insights based on your symptom patterns</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.map((insight: any, index: number) => (
                <div 
                  key={index} 
                  className={`p-3 rounded-lg border-l-4 ${
                    insight.severity === 'high' ? 'border-red-500 bg-red-50' :
                    insight.severity === 'medium' ? 'border-yellow-500 bg-yellow-50' :
                    'border-blue-500 bg-blue-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium">{insight.message}</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Type: {insight.insight_type.replace('_', ' ')}
                      </div>
                    </div>
                    <Badge 
                      variant={insight.severity === 'high' ? 'destructive' : 'secondary'}
                      className="ml-2"
                    >
                      {insight.severity}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SymptomTrendsChart;
