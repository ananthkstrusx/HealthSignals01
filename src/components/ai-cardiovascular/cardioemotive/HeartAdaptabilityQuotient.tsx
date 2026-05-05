import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Activity, TrendingUp, Heart, Clock, Zap } from 'lucide-react';

export const HeartAdaptabilityQuotient: React.FC = () => {
  const haqData = {
    current: 82,
    category: 'Excellent',
    percentile: 87,
    trend: '+5',
    components: {
      hrvRecovery: { value: 88, status: 'excellent', label: 'HRV Recovery Speed' },
      emotionalNormalization: { value: 79, status: 'good', label: 'Emotional Reset Time' },
      autonomicBalance: { value: 85, status: 'excellent', label: 'Autonomic Balance Restoration' },
      stressResilience: { value: 76, status: 'good', label: 'Stress Response Resilience' }
    },
    recentTests: [
      { date: '2025-10-24', score: 82, type: 'Passive Monitoring', trigger: 'Work stress' },
      { date: '2025-10-23', score: 80, type: 'Post-exercise', trigger: 'Physical activity' },
      { date: '2025-10-22', score: 84, type: 'Emotional event', trigger: 'Family conversation' }
    ]
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'good':
        return 'text-blue-600 dark:text-blue-400';
      case 'moderate':
        return 'text-amber-600 dark:text-amber-400';
      default:
        return 'text-muted-foreground';
    }
  };

  const getCategoryColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 60) return 'text-blue-600 dark:text-blue-400';
    if (score >= 40) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-united-navy/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-united-navy dark:text-united-gold" />
            Heart Adaptability Quotient (HAQ™)
          </CardTitle>
          <CardDescription>
            Measures how well your cardiovascular system recovers from stress — your heart's resilience score
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Current HAQ Score */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Your HAQ Score</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className={`text-6xl font-bold ${getCategoryColor(haqData.current)}`}>
                {haqData.current}
              </p>
              <p className="text-sm text-muted-foreground">out of 100</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge variant="default" className="gap-1">
                <TrendingUp className="h-3 w-3" />
                {haqData.trend} points
              </Badge>
              <Badge variant="outline">
                Top {100 - haqData.percentile}%
              </Badge>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Overall Resilience</span>
              <span className={`text-sm font-semibold ${getCategoryColor(haqData.current)}`}>
                {haqData.category}
              </span>
            </div>
            <Progress value={haqData.current} className="h-3" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Poor</span>
              <span>Moderate</span>
              <span>Good</span>
              <span>Excellent</span>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-united-navy/5 border border-united-navy/20">
            <p className="text-sm">
              <strong className="text-united-navy dark:text-united-gold">Your heart shows excellent recovery capacity.</strong>
              {' '}Your cardiovascular system demonstrates strong resilience and rapid adaptation 
              to both physical and emotional stress. Continue maintaining this through consistent 
              activity and recovery patterns.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Component Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recovery Components</CardTitle>
          <CardDescription>
            Key factors contributing to your adaptability score
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {Object.entries(haqData.components).map(([key, component]) => (
            <div key={key} className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{component.label}</p>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={getStatusColor(component.status)}>
                    {component.status}
                  </Badge>
                  <span className="text-sm font-semibold">
                    {component.value}/100
                  </span>
                </div>
              </div>
              <Progress value={component.value} className="h-2" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Recent Digital Stress Tests */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Recent Recovery Events
          </CardTitle>
          <CardDescription>
            Passive stress tests captured during daily activities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {haqData.recentTests.map((test, index) => (
              <div 
                key={index} 
                className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:bg-accent/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full ${getCategoryColor(test.score)} bg-current/10 flex items-center justify-center`}>
                    <span className={`text-sm font-bold ${getCategoryColor(test.score)}`}>
                      {test.score}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">{test.type}</p>
                    <p className="text-xs text-muted-foreground">{test.trigger}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">{test.date}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* What This Means */}
      <Card className="border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Zap className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            What Your HAQ Score Means
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Heart className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium">Strong Cardiovascular Resilience</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Your heart recovers quickly and efficiently from stress events, indicating excellent cardiovascular fitness and autonomic balance.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <Activity className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium">Adaptive Stress Response</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Your body demonstrates healthy adaptation to both physical exertion and emotional challenges, returning to baseline efficiently.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
