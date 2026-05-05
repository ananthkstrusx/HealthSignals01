
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { TrendingUp, Users, Target, Brain, Zap } from 'lucide-react';

const BehavioralAnalytics: React.FC = () => {
  const { data: nudgeMetrics } = useQuery({
    queryKey: ['behavioral-nudge-metrics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_nudges')
        .select(`
          id,
          title,
          nudge_type,
          motivation_score,
          ability_score,
          trigger_effectiveness,
          effectiveness_score,
          status,
          created_at
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    }
  });

  const { data: responseMetrics } = useQuery({
    queryKey: ['behavioral-response-metrics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('behavioral_nudge_responses')
        .select(`
          response_type,
          motivation_level,
          ability_level,
          response_time_seconds,
          created_at
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return data || [];
    }
  });

  // Calculate behavioral insights
  const getInsights = () => {
    if (!nudgeMetrics || !responseMetrics) return null;

    const totalNudges = nudgeMetrics.length;
    const avgEffectiveness = nudgeMetrics.reduce((acc, n) => acc + (n.effectiveness_score || 0), 0) / totalNudges;
    const avgMotivation = nudgeMetrics.reduce((acc, n) => acc + n.motivation_score, 0) / totalNudges;
    const avgAbility = nudgeMetrics.reduce((acc, n) => acc + n.ability_score, 0) / totalNudges;
    const avgTrigger = nudgeMetrics.reduce((acc, n) => acc + n.trigger_effectiveness, 0) / totalNudges;

    const responseTypes = responseMetrics.reduce((acc, r) => {
      acc[r.response_type] = (acc[r.response_type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const completionRate = ((responseTypes.completed || 0) / responseMetrics.length) * 100;

    return {
      totalNudges,
      avgEffectiveness,
      avgMotivation,
      avgAbility,
      avgTrigger,
      completionRate,
      responseTypes,
    };
  };

  const insights = getInsights();

  if (!insights) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-muted-foreground">
              Loading behavioral analytics...
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const foggModelData = [
    { name: 'Motivation', value: insights.avgMotivation, fill: '#8884d8' },
    { name: 'Ability', value: insights.avgAbility, fill: '#82ca9d' },
    { name: 'Trigger', value: insights.avgTrigger, fill: '#ffc658' },
  ];

  const responseData = Object.entries(insights.responseTypes).map(([type, count]) => ({
    name: type.charAt(0).toUpperCase() + type.slice(1),
    value: count,
    fill: type === 'completed' ? '#22c55e' : type === 'acknowledged' ? '#3b82f6' : 
          type === 'dismissed' ? '#f59e0b' : '#ef4444'
  }));

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Brain className="h-4 w-4 text-blue-500" />
              <div className="text-sm font-medium">Avg Effectiveness</div>
            </div>
            <div className="text-2xl font-bold">
              {insights.avgEffectiveness.toFixed(1)}%
            </div>
            <Progress value={insights.avgEffectiveness} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Target className="h-4 w-4 text-green-500" />
              <div className="text-sm font-medium">Completion Rate</div>
            </div>
            <div className="text-2xl font-bold">
              {insights.completionRate.toFixed(1)}%
            </div>
            <Progress value={insights.completionRate} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-purple-500" />
              <div className="text-sm font-medium">Total Nudges</div>
            </div>
            <div className="text-2xl font-bold">
              {insights.totalNudges}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-orange-500" />
              <div className="text-sm font-medium">Fogg Score</div>
            </div>
            <div className="text-2xl font-bold">
              {((insights.avgMotivation + insights.avgAbility + insights.avgTrigger) / 3).toFixed(1)}
            </div>
            <div className="text-xs text-muted-foreground">M×A×T Average</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Fogg Model Components</CardTitle>
            <CardDescription>
              Average scores for Motivation, Ability, and Trigger effectiveness
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={foggModelData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 10]} />
                <Tooltip />
                <Bar dataKey="value" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Response Distribution</CardTitle>
            <CardDescription>
              How users respond to behavioral nudges
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={responseData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {responseData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Behavioral Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Behavioral Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">Optimization Opportunities</h4>
              {insights.avgMotivation < 6 && (
                <Badge variant="outline" className="mr-2">
                  🎯 Increase motivation with personal relevance
                </Badge>
              )}
              {insights.avgAbility < 6 && (
                <Badge variant="outline" className="mr-2">
                  ⚡ Simplify actions to improve ability
                </Badge>
              )}
              {insights.avgTrigger < 6 && (
                <Badge variant="outline" className="mr-2">
                  🔔 Optimize trigger timing and prominence
                </Badge>
              )}
              {insights.completionRate < 50 && (
                <Badge variant="outline" className="mr-2">
                  📈 Focus on completion rate improvement
                </Badge>
              )}
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">Performance Indicators</h4>
              {insights.avgEffectiveness > 70 && (
                <Badge variant="default" className="mr-2">
                  ✅ High effectiveness achieved
                </Badge>
              )}
              {insights.completionRate > 60 && (
                <Badge variant="default" className="mr-2">
                  🎉 Good completion rate
                </Badge>
              )}
              {insights.totalNudges > 10 && (
                <Badge variant="default" className="mr-2">
                  📊 Sufficient data for insights
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BehavioralAnalytics;
