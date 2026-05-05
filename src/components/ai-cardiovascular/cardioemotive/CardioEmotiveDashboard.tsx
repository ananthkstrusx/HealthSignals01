import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Heart, Activity, Waves, Brain, TrendingUp, AlertTriangle } from 'lucide-react';

export const CardioEmotiveDashboard: React.FC = () => {
  // Mock data - in production, fetch from user's actual measurements
  const metrics = [
    {
      id: 'ecci',
      name: 'Emotional-Cardiac Coupling',
      acronym: 'ECCI™',
      value: 0.68,
      status: 'moderate',
      icon: Heart,
      description: 'Correlation between emotional variance and heart rhythm',
      trend: '+0.12',
      insight: 'Elevated emotional reactivity detected this week'
    },
    {
      id: 'haq',
      name: 'Heart Adaptability',
      acronym: 'HAQ™',
      value: 82,
      status: 'excellent',
      icon: Activity,
      description: 'Cardiovascular recovery resilience score',
      trend: '+5',
      insight: 'Excellent recovery after stress cues'
    },
    {
      id: 'shss',
      name: 'Silent Stress Signature',
      acronym: 'SHSS™',
      value: 0.34,
      status: 'low',
      icon: Waves,
      description: 'Hidden autonomic activation level',
      trend: '+0.08',
      insight: 'Minor elevation in autonomic load detected'
    },
    {
      id: 'csm',
      name: 'Cognitive Synchrony',
      acronym: 'CSM™',
      value: 0.87,
      status: 'excellent',
      icon: Brain,
      description: 'Neuro-cardiac coherence measure',
      trend: '-0.02',
      insight: 'Strong coherence between cognition and heart rhythm'
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'good':
        return 'text-blue-600 dark:text-blue-400';
      case 'moderate':
        return 'text-amber-600 dark:text-amber-400';
      case 'low':
        return 'text-green-600 dark:text-green-400';
      default:
        return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      excellent: 'default',
      good: 'secondary',
      moderate: 'outline',
      low: 'secondary'
    };
    return variants[status] || 'secondary';
  };

  return (
    <div className="space-y-6">
      {/* Overall Status Card */}
      <Card className="border-united-navy/20">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-united-navy dark:text-united-gold" />
                Today's CardioEmotive Status
              </CardTitle>
              <CardDescription className="mt-1">
                Real-time fusion of emotion and cardiovascular physiology
              </CardDescription>
            </div>
            <Badge variant="default" className="bg-united-navy/10 text-united-navy dark:text-united-gold border-united-navy/20">
              <TrendingUp className="h-3 w-3 mr-1" />
              Active Monitoring
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              const valueDisplay = metric.id === 'haq' 
                ? `${metric.value}/100` 
                : metric.value.toFixed(2);
              const progressValue = metric.id === 'haq' 
                ? metric.value 
                : metric.value * 100;

              return (
                <Card key={metric.id} className="border-border/50">
                  <CardContent className="pt-6 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-lg bg-united-navy/10 ${getStatusColor(metric.status)}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-muted-foreground truncate">
                            {metric.acronym}
                          </p>
                          <p className={`text-2xl font-bold ${getStatusColor(metric.status)}`}>
                            {valueDisplay}
                          </p>
                        </div>
                      </div>
                      <Badge variant={getStatusBadge(metric.status)} className="text-xs">
                        {metric.trend}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2">
                      <Progress value={progressValue} className="h-2" />
                      <p className="text-xs text-muted-foreground">
                        {metric.name}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* AI Insights Card */}
      <Card className="border-united-navy/20 bg-united-navy/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-united-navy dark:text-united-gold" />
            AI CardioEmotive Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-background/80 border border-border/50">
              <Heart className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">Elevated Emotional-Cardiac Coupling</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Your cardiac pattern shows strong coupling to emotional stress this week. 
                  Increased cardiac reactivity index (+0.22). Consider rest or guided breathing exercises.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-background/80 border border-border/50">
              <Activity className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">Excellent Heart Resilience</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Your Heart Adaptability Quotient is 82 — excellent recovery after stress cues. 
                  Keep maintaining this resilience through consistent activity and rest patterns.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-background/80 border border-border/50">
              <Waves className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">Minor Silent Stress Detection</p>
                <p className="text-xs text-muted-foreground mt-1">
                  AI detected mild autonomic load increase without external stressors. 
                  Consider reviewing sleep quality and lifestyle habits.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
