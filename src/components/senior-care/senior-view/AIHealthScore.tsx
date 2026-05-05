import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Heart, Brain, Activity, TrendingUp, Sparkles, Clock, AlertCircle } from 'lucide-react';
import { useAIHealthInsights } from '@/hooks/health-data/useAIHealthInsights';
import { formatDistanceToNow } from 'date-fns';

export const AIHealthScore = () => {
  const { insights, isLoading } = useAIHealthInsights();

  const scores = [
    { label: 'Overall Health', value: insights.overallHealth, icon: Heart, color: 'text-green-500' },
    { label: 'Heart Health', value: insights.heartHealth, icon: Heart, color: 'text-red-500' },
    { label: 'Brain Health', value: insights.brainHealth, icon: Brain, color: 'text-purple-500' },
    { label: 'Activity Level', value: insights.activityLevel, icon: Activity, color: 'text-blue-500' }
  ];

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'bg-success';
    if (score >= 60) return 'bg-warning';
    return 'bg-destructive';
  };

  if (isLoading) {
    return (
      <Card className="border-primary/20 bg-gradient-to-br from-card to-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Health Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading health insights...</p>
        </CardContent>
      </Card>
    );
  }

  if (!insights.hasData) {
    return (
      <Card className="border-primary/20 bg-gradient-to-br from-card to-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Health Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">
            No AI health scan data available yet. Complete an AI health scan to see your personalized insights.
          </p>
          <Badge variant="outline" className="gap-1">
            <AlertCircle className="h-3 w-3" />
            Awaiting First Scan
          </Badge>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card to-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          AI Health Insights
        </CardTitle>
        {insights.timestamp && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Last updated {formatDistanceToNow(new Date(insights.timestamp), { addSuffix: true })}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {insights.llmInsights?.userGuidance && (
          <Alert className="bg-primary/5 border-primary/20">
            <Sparkles className="h-4 w-4 text-primary" />
            <AlertDescription className="text-sm">
              {insights.llmInsights.userGuidance}
            </AlertDescription>
          </Alert>
        )}
        
        <div className="space-y-3">
          {scores.map((score, index) => {
            const IconComponent = score.icon;
            return (
              <div key={index} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <IconComponent className={`h-4 w-4 ${score.color}`} />
                    {score.label}
                  </span>
                  <span className="text-sm font-bold">{score.value}%</span>
                </div>
                <Progress value={score.value} className={getScoreColor(score.value)} />
              </div>
            );
          })}
        </div>

        {insights.llmInsights?.alerts && insights.llmInsights.alerts.length > 0 && (
          <div className="pt-3 border-t">
            <p className="text-xs font-medium mb-2">⚠️ Health Alerts:</p>
            <ul className="space-y-1">
              {insights.llmInsights.alerts.map((alert, idx) => (
                <li key={idx} className="text-xs text-muted-foreground">• {alert}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
