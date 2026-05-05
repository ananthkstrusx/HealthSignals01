import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Brain, Heart, MessageSquare, TrendingDown, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export const CognitiveSynchronyMetric: React.FC = () => {
  const csmData = {
    current: 0.87,
    status: 'excellent',
    baseline: 0.91,
    trend: '-0.02',
    confidence: 0.92,
    components: {
      speechTiming: { value: 0.89, status: 'excellent', label: 'Speech Cadence Coherence' },
      emotionalTone: { value: 0.85, status: 'good', label: 'Emotional-Cardiac Alignment' },
      hrRhythm: { value: 0.90, status: 'excellent', label: 'Heart Rhythm Stability' },
      neurocardiacCoupling: { value: 0.84, status: 'good', label: 'Neuro-Cardiac Integration' }
    },
    insights: [
      'Strong coherence between cognition and heart rhythm detected',
      'Speech timing shows healthy synchronization with cardiac patterns',
      'Minor desynchronization may indicate mild fatigue or cognitive load'
    ],
    contextualFactors: [
      { factor: 'Time of Day', impact: 'Evening measurement - slight natural reduction', level: 'normal' },
      { factor: 'Recent Activity', impact: 'Post-work cognitive load detected', level: 'mild' },
      { factor: 'Sleep Quality', impact: 'Good quality sleep maintained', level: 'positive' }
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
      case 'low':
        return 'text-rose-600 dark:text-rose-400';
      default:
        return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      excellent: 'default',
      good: 'secondary',
      moderate: 'outline',
      low: 'destructive'
    };
    return variants[status] || 'secondary';
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'positive':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'normal':
        return 'text-blue-600 dark:text-blue-400';
      case 'mild':
        return 'text-amber-600 dark:text-amber-400';
      default:
        return 'text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-united-navy/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-united-navy dark:text-united-gold" />
            Cognitive Synchrony Metric (CSM™)
          </CardTitle>
          <CardDescription>
            Measures coherence between speech timing, emotional tone, and heart rhythm — 
            unifying mental and physical health assessment
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Status Alert */}
      {csmData.trend.startsWith('-') && parseFloat(csmData.trend) < -0.05 && (
        <Alert className="border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20">
          <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertDescription className="text-sm">
            <strong>Minor Loss in Cognitive-Heart Synchrony:</strong> Small decrease detected. 
            May indicate elevated cognitive load or fatigue. Consider rest and recovery activities.
          </AlertDescription>
        </Alert>
      )}

      {/* Current CSM Score */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Current Synchrony Score</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className={`text-6xl font-bold ${getStatusColor(csmData.status)}`}>
                {csmData.current.toFixed(2)}
              </p>
              <p className="text-sm text-muted-foreground">
                Baseline: {csmData.baseline.toFixed(2)} | Confidence: {(csmData.confidence * 100).toFixed(0)}%
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge variant={getStatusBadge(csmData.status)}>
                {csmData.status.toUpperCase()}
              </Badge>
              <Badge variant="outline" className="gap-1">
                <TrendingDown className="h-3 w-3" />
                {csmData.trend}
              </Badge>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Neuro-Cardiac Coherence</p>
            <Progress value={csmData.current * 100} className="h-3" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Dissonant (0.0)</span>
              <span>Moderate (0.5)</span>
              <span>Harmonious (1.0)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-united-navy/5 border border-united-navy/20">
              <div className="flex items-center gap-2 mb-2">
                <Brain className="h-5 w-5 text-united-navy dark:text-united-gold" />
                <span className="text-sm font-medium">Cognitive State</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Speech patterns and emotional expression show healthy alignment with baseline cognitive function.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-united-navy/5 border border-united-navy/20">
              <div className="flex items-center gap-2 mb-2">
                <Heart className="h-5 w-5 text-united-navy dark:text-united-gold" />
                <span className="text-sm font-medium">Cardiac Alignment</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Heart rhythm demonstrates strong synchronization with cognitive and emotional signals.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Component Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Synchrony Components</CardTitle>
          <CardDescription>
            Multi-modal signals contributing to neuro-cardiac coherence
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {Object.entries(csmData.components).map(([key, component]) => {
            const icon = key === 'speechTiming' ? MessageSquare :
                        key === 'emotionalTone' ? Brain :
                        key === 'hrRhythm' ? Heart : Brain;
            const Icon = icon;

            return (
              <div key={key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <p className="text-sm font-medium">{component.label}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getStatusBadge(component.status)}>
                      {component.status}
                    </Badge>
                    <span className="text-sm font-semibold">
                      {component.value.toFixed(2)}
                    </span>
                  </div>
                </div>
                <Progress value={component.value * 100} className="h-2" />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Contextual Factors */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Contextual Analysis</CardTitle>
          <CardDescription>
            Factors influencing your current synchrony level
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {csmData.contextualFactors.map((item, index) => (
              <div 
                key={index}
                className="flex items-start gap-3 p-3 rounded-lg border border-border/50"
              >
                <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${getLevelColor(item.level)} bg-current`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{item.factor}</p>
                  <p className="text-xs text-muted-foreground mt-1">{item.impact}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AI Insights */}
      <Card className="border-united-navy/20 bg-united-navy/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Brain className="h-5 w-5 text-united-navy dark:text-united-gold" />
            AI-Generated Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {csmData.insights.map((insight, index) => (
              <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-background/80 border border-border/50">
                <AlertCircle className="h-4 w-4 text-united-navy dark:text-united-gold mt-0.5 flex-shrink-0" />
                <p className="text-sm">{insight}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Clinical Relevance */}
      <Card className="border-purple-200 dark:border-purple-900 bg-purple-50/50 dark:bg-purple-950/20">
        <CardHeader>
          <CardTitle className="text-lg">Clinical Relevance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-purple-600/10 dark:bg-purple-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">!</span>
              </div>
              <p className="text-sm">
                <strong>Early Neuro-Cardiac Warning:</strong> Low synchrony can signal dissonance 
                often preceding acute cardiac or neurological events.
              </p>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-purple-600/10 dark:bg-purple-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">🔗</span>
              </div>
              <p className="text-sm">
                <strong>Integrated Health Bridge:</strong> Connects Forecura's NeuroPsychiatry AI 
                with Cardiovascular Intelligence for holistic assessment.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-purple-600/10 dark:bg-purple-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">💡</span>
              </div>
              <p className="text-sm">
                <strong>Unique Innovation:</strong> No other system currently measures real-time 
                coherence between speech patterns, emotion, and cardiac rhythm for daily health monitoring.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
