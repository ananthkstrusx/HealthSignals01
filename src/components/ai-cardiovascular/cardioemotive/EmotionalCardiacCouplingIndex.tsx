import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Heart, Brain, TrendingUp, Sparkles, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export const EmotionalCardiacCouplingIndex: React.FC = () => {
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Mock data - replace with actual AI analysis
  const eccData = {
    current: 0.68,
    baseline: 0.52,
    trend: '+0.16',
    status: 'elevated',
    components: [
      { name: 'Facial Emotion Variance', value: 0.72, weight: 0.35 },
      { name: 'Speech Sentiment Shift', value: 0.65, weight: 0.30 },
      { name: 'HRV Reactivity', value: 0.71, weight: 0.25 },
      { name: 'Autonomic Stability', value: 0.58, weight: 0.10 }
    ],
    insights: [
      'Your emotional expressions correlate strongly with heart rhythm changes',
      'Detected increased cardiac reactivity during periods of expressed stress',
      'Personal stress-to-heart signature shows heightened coupling this week'
    ],
    recommendations: [
      'Practice guided breathing exercises 2x daily',
      'Consider mindfulness meditation during high-stress periods',
      'Monitor sleep quality - poor sleep amplifies emotional-cardiac coupling'
    ]
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    
    // Simulate AI analysis
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    toast({
      title: "ECCI Analysis Complete",
      description: "Your emotional-cardiac coupling profile has been updated",
    });
    
    setIsAnalyzing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'elevated':
        return 'text-amber-600 dark:text-amber-400';
      case 'normal':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'high':
        return 'text-rose-600 dark:text-rose-400';
      default:
        return 'text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="border-united-navy/20">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-united-navy dark:text-united-gold" />
                Emotional-Cardiac Coupling Index (ECCI™)
              </CardTitle>
              <CardDescription>
                Measures how emotional stress correlates with physiological cardiac load
              </CardDescription>
            </div>
            <Button 
              onClick={handleAnalyze} 
              disabled={isAnalyzing}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              {isAnalyzing ? 'Analyzing...' : 'Analyze Now'}
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Current ECCI Score */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Current ECCI Score</CardTitle>
          <CardDescription>
            Your personal emotional-cardiac reactivity profile
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className={`text-5xl font-bold ${getStatusColor(eccData.status)}`}>
                {eccData.current.toFixed(2)}
              </p>
              <p className="text-sm text-muted-foreground">
                Baseline: {eccData.baseline.toFixed(2)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge variant="outline" className="gap-1">
                <TrendingUp className="h-3 w-3" />
                {eccData.trend} from baseline
              </Badge>
              <Badge variant={eccData.status === 'elevated' ? 'default' : 'secondary'}>
                {eccData.status.toUpperCase()}
              </Badge>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Coupling Strength</p>
            <Progress value={eccData.current * 100} className="h-3" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Low (0.0)</span>
              <span>Moderate (0.5)</span>
              <span>High (1.0)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Component Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">ECCI Component Analysis</CardTitle>
          <CardDescription>
            Multi-modal signals contributing to your coupling index
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {eccData.components.map((component, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{component.name}</p>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    Weight: {(component.weight * 100).toFixed(0)}%
                  </span>
                  <span className="text-sm font-semibold">
                    {component.value.toFixed(2)}
                  </span>
                </div>
              </div>
              <Progress value={component.value * 100} className="h-2" />
            </div>
          ))}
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
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {eccData.insights.map((insight, index) => (
              <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-background/80 border border-border/50">
                <AlertCircle className="h-4 w-4 text-united-navy dark:text-united-gold mt-0.5 flex-shrink-0" />
                <p className="text-sm">{insight}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card className="border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            Personalized Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {eccData.recommendations.map((rec, index) => (
              <li key={index} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600/10 dark:bg-emerald-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {index + 1}
                  </span>
                </div>
                <p className="text-sm flex-1">{rec}</p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};
