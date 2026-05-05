
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { Calendar, TrendingUp, Heart, Brain, Filter } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, subWeeks } from 'date-fns';

interface MoodEntry {
  id: string;
  user_id: string;
  text: string;
  input_type: 'text' | 'voice';
  sentiment_label: string;
  sentiment_score: number;
  sentiment_confidence: number;
  emotions: Array<{
    emotion: string;
    confidence: number;
  }>;
  analysis_date: string;
  created_at: string;
}

interface DailyMoodData {
  date: string;
  sentiment_score: number;
  confidence: number;
  dominant_emotion: string;
  entry_count: number;
}

interface WeeklyStats {
  averageSentiment: number;
  averageConfidence: number;
  totalEntries: number;
  emotionDistribution: Array<{
    emotion: string;
    count: number;
    percentage: number;
  }>;
  sentimentDistribution: Array<{
    sentiment: string;
    count: number;
    percentage: number;
  }>;
}

const WeeklyMoodDashboard: React.FC = () => {
  const { user } = useAuth();
  const [moodData, setMoodData] = useState<MoodEntry[]>([]);
  const [weeklyData, setWeeklyData] = useState<DailyMoodData[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null);
  const [selectedWeek, setSelectedWeek] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'text' | 'voice'>('all');

  const emotionColors = {
    joy: '#FCD34D',
    sadness: '#60A5FA',
    anger: '#F87171',
    fear: '#A78BFA',
    surprise: '#34D399',
    disgust: '#9CA3AF',
    neutral: '#E5E7EB'
  };

  const sentimentColors = {
    positive: '#10B981',
    negative: '#EF4444',
    neutral: '#6B7280'
  };

  useEffect(() => {
    if (user?.id) {
      fetchMoodData();
    }
  }, [user?.id, selectedWeek, filter]);

  const fetchMoodData = async () => {
    setLoading(true);
    try {
      const weekStart = startOfWeek(selectedWeek);
      const weekEnd = endOfWeek(selectedWeek);

      // Use raw query to avoid type issues with the new table
      let query = supabase
        .from('sentiment_emotion_analyses')
        .select('*')
        .eq('user_id', user?.id)
        .gte('analysis_date', weekStart.toISOString())
        .lte('analysis_date', weekEnd.toISOString())
        .order('analysis_date', { ascending: true });

      if (filter !== 'all') {
        query = query.eq('input_type', filter);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching mood data:', error);
        return;
      }

      // Cast the data to our expected type structure
      const typedData = (data || []).map(item => ({
        id: item.id,
        user_id: item.user_id,
        text: item.text,
        input_type: item.input_type as 'text' | 'voice',
        sentiment_label: item.sentiment_label,
        sentiment_score: item.sentiment_score,
        sentiment_confidence: item.sentiment_confidence,
        emotions: item.emotions || [],
        analysis_date: item.analysis_date,
        created_at: item.created_at
      })) as MoodEntry[];

      setMoodData(typedData);
      processMoodData(typedData, weekStart, weekEnd);
    } catch (error) {
      console.error('Error fetching mood data:', error);
    } finally {
      setLoading(false);
    }
  };

  const processMoodData = (data: MoodEntry[], weekStart: Date, weekEnd: Date) => {
    // Create daily data structure
    const daysOfWeek = eachDayOfInterval({ start: weekStart, end: weekEnd });
    const dailyData: DailyMoodData[] = daysOfWeek.map(day => {
      const dayEntries = data.filter(entry => 
        format(new Date(entry.analysis_date), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd')
      );

      if (dayEntries.length === 0) {
        return {
          date: format(day, 'MMM dd'),
          sentiment_score: 0,
          confidence: 0,
          dominant_emotion: 'neutral',
          entry_count: 0
        };
      }

      const avgSentiment = dayEntries.reduce((sum, entry) => sum + entry.sentiment_score, 0) / dayEntries.length;
      const avgConfidence = dayEntries.reduce((sum, entry) => sum + entry.sentiment_confidence, 0) / dayEntries.length;
      
      // Find dominant emotion
      const emotionCounts: Record<string, number> = {};
      dayEntries.forEach(entry => {
        if (Array.isArray(entry.emotions)) {
          entry.emotions.forEach(emotion => {
            emotionCounts[emotion.emotion] = (emotionCounts[emotion.emotion] || 0) + emotion.confidence;
          });
        }
      });
      const dominantEmotion = Object.entries(emotionCounts).reduce((a, b) => 
        emotionCounts[a[0]] > emotionCounts[b[0]] ? a : b
      )?.[0] || 'neutral';

      return {
        date: format(day, 'MMM dd'),
        sentiment_score: avgSentiment,
        confidence: avgConfidence,
        dominant_emotion: dominantEmotion,
        entry_count: dayEntries.length
      };
    });

    setWeeklyData(dailyData);

    // Calculate weekly statistics
    if (data.length > 0) {
      const avgSentiment = data.reduce((sum, entry) => sum + entry.sentiment_score, 0) / data.length;
      const avgConfidence = data.reduce((sum, entry) => sum + entry.sentiment_confidence, 0) / data.length;

      // Emotion distribution
      const emotionCounts: Record<string, number> = {};
      data.forEach(entry => {
        if (Array.isArray(entry.emotions)) {
          entry.emotions.forEach(emotion => {
            emotionCounts[emotion.emotion] = (emotionCounts[emotion.emotion] || 0) + 1;
          });
        }
      });

      const emotionDistribution = Object.entries(emotionCounts).map(([emotion, count]) => ({
        emotion,
        count,
        percentage: (count / Object.values(emotionCounts).reduce((a, b) => a + b, 0)) * 100
      })).sort((a, b) => b.count - a.count);

      // Sentiment distribution
      const sentimentCounts: Record<string, number> = {};
      data.forEach(entry => {
        sentimentCounts[entry.sentiment_label] = (sentimentCounts[entry.sentiment_label] || 0) + 1;
      });

      const sentimentDistribution = Object.entries(sentimentCounts).map(([sentiment, count]) => ({
        sentiment,
        count,
        percentage: (count / data.length) * 100
      }));

      setWeeklyStats({
        averageSentiment: avgSentiment,
        averageConfidence: avgConfidence,
        totalEntries: data.length,
        emotionDistribution,
        sentimentDistribution
      });
    } else {
      setWeeklyStats(null);
    }
  };

  const getSentimentLabel = (score: number) => {
    if (score > 0.1) return 'Positive';
    if (score < -0.1) return 'Negative';
    return 'Neutral';
  };

  const getSentimentColor = (score: number) => {
    if (score > 0.1) return '#10B981';
    if (score < -0.1) return '#EF4444';
    return '#6B7280';
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Weekly Mood Dashboard</CardTitle>
          <CardDescription>Loading mood analysis data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse h-64 bg-gray-200 rounded"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-6 w-6 text-blue-600" />
            Weekly Mood Dashboard
          </CardTitle>
          <CardDescription>
            Analyze sentiment and emotion patterns over time with confidence metrics
          </CardDescription>
          
          <div className="flex flex-wrap items-center gap-4 pt-4">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedWeek(subWeeks(selectedWeek, 1))}
              >
                ← Previous Week
              </Button>
              <span className="font-medium">
                {format(startOfWeek(selectedWeek), 'MMM dd')} - {format(endOfWeek(selectedWeek), 'MMM dd, yyyy')}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedWeek(new Date())}
                disabled={format(selectedWeek, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')}
              >
                This Week
              </Button>
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <Button
                variant={filter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('all')}
              >
                All
              </Button>
              <Button
                variant={filter === 'text' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('text')}
              >
                Text
              </Button>
              <Button
                variant={filter === 'voice' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter('voice')}
              >
                Voice
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Weekly Statistics */}
      {weeklyStats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm text-gray-600">Avg Sentiment</p>
                  <p className="font-semibold" style={{ color: getSentimentColor(weeklyStats.averageSentiment) }}>
                    {getSentimentLabel(weeklyStats.averageSentiment)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-600" />
                <div>
                  <p className="text-sm text-gray-600">Avg Confidence</p>
                  <p className="font-semibold">{(weeklyStats.averageConfidence * 100).toFixed(1)}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-red-600" />
                <div>
                  <p className="text-sm text-gray-600">Total Entries</p>
                  <p className="font-semibold">{weeklyStats.totalEntries}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline">
                  {weeklyStats.emotionDistribution[0]?.emotion || 'No data'}
                </Badge>
                <div>
                  <p className="text-sm text-gray-600">Dominant Emotion</p>
                  <p className="font-semibold">{weeklyStats.emotionDistribution[0]?.percentage.toFixed(1) || 0}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Daily Mood Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Mood Trend</CardTitle>
          <CardDescription>
            Sentiment scores and confidence levels throughout the week
          </CardDescription>
        </CardHeader>
        <CardContent>
          {weeklyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis domain={[-1, 1]} />
                <Tooltip 
                  formatter={(value: number, name: string) => [
                    name === 'sentiment_score' ? value.toFixed(3) : `${(value * 100).toFixed(1)}%`,
                    name === 'sentiment_score' ? 'Sentiment Score' : 'Confidence'
                  ]}
                />
                <Line 
                  type="monotone" 
                  dataKey="sentiment_score" 
                  stroke="#3B82F6" 
                  strokeWidth={2}
                  name="Sentiment Score"
                />
                <Line 
                  type="monotone" 
                  dataKey="confidence" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  name="Confidence"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center text-gray-500 py-12">
              No mood data available for this week
            </div>
          )}
        </CardContent>
      </Card>

      {/* Emotion and Sentiment Distribution */}
      {weeklyStats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Emotion Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Emotion Distribution</CardTitle>
              <CardDescription>
                Breakdown of detected emotions this week
              </CardDescription>
            </CardHeader>
            <CardContent>
              {weeklyStats.emotionDistribution.length > 0 ? (
                <div className="space-y-3">
                  {weeklyStats.emotionDistribution.map((emotion, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Badge 
                          variant="outline"
                          style={{ 
                            backgroundColor: emotionColors[emotion.emotion as keyof typeof emotionColors] || '#E5E7EB',
                            color: '#1F2937'
                          }}
                        >
                          {emotion.emotion}
                        </Badge>
                        <span className="text-sm font-medium">{emotion.percentage.toFixed(1)}%</span>
                      </div>
                      <Progress value={emotion.percentage} className="h-2" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  No emotion data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sentiment Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Sentiment Distribution</CardTitle>
              <CardDescription>
                Overall sentiment breakdown for the week
              </CardDescription>
            </CardHeader>
            <CardContent>
              {weeklyStats.sentimentDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={weeklyStats.sentimentDistribution}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="percentage"
                      nameKey="sentiment"
                    >
                      {weeklyStats.sentimentDistribution.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={sentimentColors[entry.sentiment.toLowerCase() as keyof typeof sentimentColors] || '#6B7280'} 
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  No sentiment data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default WeeklyMoodDashboard;
