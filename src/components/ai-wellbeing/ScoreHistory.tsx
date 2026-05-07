
import React, { memo,  useState  } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Download, TrendingUp, TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { useAIWellBeingScores } from '@/hooks/useAIWellBeingScores';

const ScoreHistory = () => {
  const { scores, isLoading } = useAIWellBeingScores();
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month');

  // Convert scores to chart data format
  const historyData = scores.map(score => ({
    date: score.created_at,
    score: score.overall_score,
    category: score.score_category
  })).reverse(); // Reverse to show chronological order

  const getScoreChange = () => {
    if (historyData.length < 2) return null;
    const current = historyData[historyData.length - 1].score;
    const previous = historyData[historyData.length - 2].score;
    return current - previous;
  };

  const scoreChange = getScoreChange();

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getStatistics = () => {
    if (historyData.length === 0) {
      return {
        current: 0,
        average: 0,
        highest: 0,
        lowest: 0,
        variance: 0
      };
    }

    const scores = historyData.map(h => h.score);
    const current = scores[scores.length - 1];
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const highest = Math.max(...scores);
    const lowest = Math.min(...scores);
    
    // Calculate variance
    const avgDiff = scores.reduce((sum, score) => sum + Math.abs(score - average), 0) / scores.length;

    return {
      current,
      average: Math.round(average * 10) / 10,
      highest,
      lowest,
      variance: Math.round(avgDiff * 10) / 10
    };
  };

  const stats = getStatistics();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">Loading score history...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (historyData.length === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Score History & Trends
            </CardTitle>
            <CardDescription>
              Track your Well Being Score over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <p className="text-gray-600">No score history available yet.</p>
              <p className="text-sm text-gray-500 mt-2">
                Calculate and save your first Well Being Score to see trends here.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Score History & Trends
              </CardTitle>
              <CardDescription>
                Track your Well Being Score over time
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {scoreChange !== null && (
                <Badge 
                  variant={scoreChange >= 0 ? "default" : "destructive"}
                  className="flex items-center gap-1"
                >
                  {scoreChange >= 0 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {scoreChange >= 0 ? '+' : ''}{scoreChange}
                </Badge>
              )}
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="flex gap-2">
              {(['week', 'month', 'quarter', 'year'] as const).map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimeRange(range)}
                  className="capitalize"
                >
                  {range}
                </Button>
              ))}
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyData}>
                <defs>
                  <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={formatDate}
                  fontSize={12}
                />
                <YAxis 
                  domain={[0, 100]}
                  fontSize={12}
                />
                <Tooltip 
                  labelFormatter={(value) => `Date: ${formatDate(value as string)}`}
                  formatter={(value: number) => [`${value}`, 'Score']}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#3b82f6"
                  fill="url(#scoreGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Score Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-600">Current Score:</span>
                <span className="font-semibold">{stats.current}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Average (All Time):</span>
                <span className="font-semibold">{stats.average}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Highest Score:</span>
                <span className="font-semibold text-green-600">{stats.highest}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Lowest Score:</span>
                <span className="font-semibold text-red-600">{stats.lowest}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Variance:</span>
                <span className="font-semibold">±{stats.variance}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Assessments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {historyData.slice(-5).reverse().map((entry, index) => (
                <div key={index} className="flex items-center justify-between p-2 rounded border">
                  <div>
                    <div className="font-medium">{formatDate(entry.date)}</div>
                    <div className="text-sm text-gray-600">{entry.category}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{entry.score}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ScoreHistory;
