
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Brain, TrendingUp, AlertTriangle, Calendar, Lightbulb } from 'lucide-react';

interface MoodCheckin {
  id: string;
  user_id: string;
  date: string;
  mood_score: number;
  energy_level: number;
  stress_level: number;
  sleep_quality: number;
  mood_tags: string[];
  notes: string;
  created_at: string;
  updated_at: string;
}

interface DailyEvent {
  id: string;
  user_id: string;
  date: string;
  event_type: string;
  event_title: string;
  event_description: string;
  impact_on_mood: number;
  event_tags: string[];
  created_at: string;
  updated_at: string;
}

interface MoodPrediction {
  id: string;
  user_id: string;
  prediction_date: string;
  predicted_mood_score: number;
  confidence_level: number;
  contributing_factors: Record<string, any>;
  prediction_model: string;
  trend_direction: string;
  risk_indicators: string[];
  recommendations: string[];
  created_at: string;
  updated_at: string;
}

interface GraphDataPoint {
  date: string;
  mood: number;
  energy: number;
  stress: number;
  predicted?: number;
  events?: DailyEvent[];
}

const PersonalEmotionalGraph: React.FC = () => {
  const { user } = useAuth();
  const [moodData, setMoodData] = useState<MoodCheckin[]>([]);
  const [events, setEvents] = useState<DailyEvent[]>([]);
  const [predictions, setPredictions] = useState<MoodPrediction[]>([]);
  const [graphData, setGraphData] = useState<GraphDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [currentTrend, setCurrentTrend] = useState<'improving' | 'stable' | 'declining'>('stable');

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, timeRange]);

  const loadData = async () => {
    try {
      setLoading(true);
      const daysBack = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysBack);

      // Load mood check-ins
      const { data: moodCheckins, error: moodError } = await supabase
        .from('daily_mood_checkins')
        .select('*')
        .eq('user_id', user?.id)
        .gte('date', startDate.toISOString().split('T')[0])
        .order('date', { ascending: true });

      if (moodError) throw moodError;

      // Load daily events
      const { data: dailyEvents, error: eventsError } = await supabase
        .from('daily_events')
        .select('*')
        .eq('user_id', user?.id)
        .gte('date', startDate.toISOString().split('T')[0])
        .order('date', { ascending: true });

      if (eventsError) throw eventsError;

      // Load mood predictions
      const { data: moodPredictions, error: predictionsError } = await supabase
        .from('mood_predictions')
        .select('*')
        .eq('user_id', user?.id)
        .gte('prediction_date', startDate.toISOString().split('T')[0])
        .order('prediction_date', { ascending: true });

      if (predictionsError) throw predictionsError;

      // Transform data with proper type handling
      const transformedMoodData: MoodCheckin[] = (moodCheckins || []).map(item => ({
        ...item,
        energy_level: item.energy_level || 5,
        stress_level: item.stress_level || 5,
        sleep_quality: item.sleep_quality || 5,
        notes: item.notes || '',
        mood_tags: Array.isArray(item.mood_tags) ? 
                  (item.mood_tags as any[]).map(tag => String(tag)) : []
      }));

      const transformedEvents: DailyEvent[] = (dailyEvents || []).map(item => ({
        ...item,
        event_description: item.event_description || '',
        impact_on_mood: item.impact_on_mood || 0,
        event_tags: Array.isArray(item.event_tags) ? 
                   (item.event_tags as any[]).map(tag => String(tag)) : []
      }));

      const transformedPredictions: MoodPrediction[] = (moodPredictions || []).map(item => ({
        ...item,
        contributing_factors: typeof item.contributing_factors === 'object' && item.contributing_factors !== null ? 
                             item.contributing_factors as Record<string, any> : {},
        risk_indicators: Array.isArray(item.risk_indicators) ? 
                        (item.risk_indicators as any[]).map(indicator => String(indicator)) : [],
        recommendations: Array.isArray(item.recommendations) ? 
                        (item.recommendations as any[]).map(rec => String(rec)) : []
      }));

      setMoodData(transformedMoodData);
      setEvents(transformedEvents);
      setPredictions(transformedPredictions);

      // Generate trajectory prediction
      if (transformedMoodData.length >= 3) {
        await generateTrajectoryPrediction(transformedMoodData, transformedEvents);
      }

      // Process graph data
      processGraphData(transformedMoodData, transformedEvents, transformedPredictions);
      
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateTrajectoryPrediction = async (moodData: MoodCheckin[], events: DailyEvent[]) => {
    try {
      // Create a simple trajectory prediction based on recent trends
      const recentMoods = moodData.slice(-7).map(m => m.mood_score);
      if (recentMoods.length < 3) return;

      const avgMood = recentMoods.reduce((a, b) => a + b) / recentMoods.length;
      const trend = recentMoods[recentMoods.length - 1] - recentMoods[0];
      
      let trendDirection: 'improving' | 'stable' | 'declining' = 'stable';
      if (trend > 1) trendDirection = 'improving';
      else if (trend < -1) trendDirection = 'declining';

      setCurrentTrend(trendDirection);

      // Generate future predictions
      const futurePredictions = [];
      for (let i = 1; i <= 7; i++) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + i);
        
        const predictedMood = Math.max(1, Math.min(10, avgMood + (trend * 0.1 * i)));
        
        futurePredictions.push({
          user_id: user?.id,
          prediction_date: futureDate.toISOString().split('T')[0],
          predicted_mood_score: predictedMood,
          confidence_level: Math.max(0.3, 0.9 - (i * 0.1)),
          contributing_factors: {
            recent_trend: trend,
            average_mood: avgMood,
            data_points: recentMoods.length
          },
          prediction_model: 'simple_trend',
          trend_direction: trendDirection,
          risk_indicators: predictedMood < 4 ? ['low_mood_predicted'] : [],
          recommendations: predictedMood < 4 ? ['Consider mood-boosting activities'] : ['Maintain current routine']
        });
      }

      // Save predictions to database
      if (futurePredictions.length > 0) {
        const { error: insertError } = await supabase
          .from('mood_predictions')
          .insert(futurePredictions);

        if (insertError) {
          console.error('Error saving predictions:', insertError);
        }
      }
    } catch (error) {
      console.error('Error generating trajectory prediction:', error);
    }
  };

  const processGraphData = (
    moodData: MoodCheckin[], 
    events: DailyEvent[], 
    predictions: MoodPrediction[]
  ) => {
    const dataMap = new Map<string, GraphDataPoint>();

    // Process mood data
    moodData.forEach(mood => {
      const date = mood.date;
      dataMap.set(date, {
        date,
        mood: mood.mood_score,
        energy: mood.energy_level,
        stress: mood.stress_level,
        events: []
      });
    });

    // Add events to corresponding dates
    events.forEach(event => {
      const existing = dataMap.get(event.date);
      if (existing) {
        existing.events = existing.events || [];
        existing.events.push(event);
      }
    });

    // Add predictions
    predictions.forEach(pred => {
      const existing = dataMap.get(pred.prediction_date);
      if (existing) {
        existing.predicted = pred.predicted_mood_score;
      } else {
        dataMap.set(pred.prediction_date, {
          date: pred.prediction_date,
          mood: 0,
          energy: 0,
          stress: 0,
          predicted: pred.predicted_mood_score,
          events: []
        });
      }
    });

    const sortedData = Array.from(dataMap.values()).sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    setGraphData(sortedData);
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving': return 'text-green-600';
      case 'declining': return 'text-red-600';
      default: return 'text-blue-600';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'declining': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default: return <Calendar className="h-4 w-4 text-blue-600" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">Loading emotional graph data...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Personal Emotional Graph & Trajectory Analysis
          </CardTitle>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {getTrendIcon(currentTrend)}
              <span className={`font-medium ${getTrendColor(currentTrend)}`}>
                {currentTrend.charAt(0).toUpperCase() + currentTrend.slice(1)} Trend
              </span>
            </div>
            <div className="flex gap-2">
              {(['7d', '30d', '90d'] as const).map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTimeRange(range)}
                >
                  {range}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Main Graph */}
      <Card>
        <CardHeader>
          <CardTitle>Mood Trajectory & Predictions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={graphData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => new Date(value).toLocaleDateString()}
                />
                <YAxis domain={[0, 10]} />
                <Tooltip 
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  formatter={(value, name) => [value, name === 'mood' ? 'Mood Score' : 
                                              name === 'energy' ? 'Energy Level' : 
                                              name === 'stress' ? 'Stress Level' : 'Predicted Mood']}
                />
                <Area
                  type="monotone"
                  dataKey="mood"
                  stroke="#8884d8"
                  fill="#8884d8"
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="energy"
                  stroke="#82ca9d"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="stress"
                  stroke="#ffc658"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="predicted"
                  stroke="#ff7300"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Insights and Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />
              AI Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {predictions.slice(0, 3).map((prediction, index) => (
              <div key={prediction.id} className="p-3 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">
                    {new Date(prediction.prediction_date).toLocaleDateString()}
                  </span>
                  <Badge variant="outline">
                    {Math.round(prediction.confidence_level * 100)}% confidence
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground mb-2">
                  Predicted mood: {prediction.predicted_mood_score.toFixed(1)}/10
                </div>
                {prediction.risk_indicators.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-sm font-medium text-red-600">Risk Indicators:</span>
                    {prediction.risk_indicators.map((risk, idx) => (
                      <Badge key={idx} variant="destructive" className="mr-1 text-xs">
                        {risk}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {predictions.flatMap(p => p.recommendations).slice(0, 5).map((rec, index) => (
              <div key={index} className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm">{rec}</p>
              </div>
            ))}
            {predictions.length === 0 && (
              <p className="text-muted-foreground text-sm">
                Add more mood check-ins to receive personalized recommendations.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Events Impact */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Events & Mood Impact</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {events.slice(0, 5).map((event) => (
              <div key={event.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <span className="font-medium">{event.event_title}</span>
                  <p className="text-sm text-muted-foreground">{event.event_description}</p>
                  <span className="text-xs text-muted-foreground">
                    {new Date(event.date).toLocaleDateString()}
                  </span>
                </div>
                <Badge 
                  variant={event.impact_on_mood > 0 ? "default" : 
                          event.impact_on_mood < 0 ? "destructive" : "secondary"}
                >
                  {event.impact_on_mood > 0 ? '+' : ''}{event.impact_on_mood}
                </Badge>
              </div>
            ))}
            {events.length === 0 && (
              <p className="text-muted-foreground text-sm text-center py-4">
                No events recorded. Track daily events to see their impact on your mood.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PersonalEmotionalGraph;
