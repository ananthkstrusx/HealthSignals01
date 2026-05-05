import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Brain, Target, MessageSquare, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const CognitiveHealthWidget: React.FC = () => {
  const navigate = useNavigate();
  
  const cognitiveScores = [
    { label: 'Memory', value: 88, icon: <Brain className="h-5 w-5" />, color: 'text-primary' },
    { label: 'Attention', value: 85, icon: <Target className="h-5 w-5" />, color: 'text-info' },
    { label: 'Language', value: 92, icon: <MessageSquare className="h-5 w-5" />, color: 'text-success' },
    { label: 'Problem Solving', value: 80, icon: <Zap className="h-5 w-5" />, color: 'text-warning' },
  ];

  const handleStartExercise = () => {
    navigate('/ai/cognitive');
  };

  return (
    <Card className="border-border bg-card shadow-md hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-bold flex items-center gap-2 text-card-foreground">
          <Brain className="h-6 w-6 text-primary" />
          Brain Health
        </CardTitle>
        <p className="text-sm text-muted-foreground mt-1">Your cognitive function is excellent!</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {cognitiveScores.map((score, index) => (
          <div key={index} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={score.color}>{score.icon}</div>
                <span className="text-sm font-medium text-card-foreground">{score.label}</span>
              </div>
              <span className="text-base font-bold text-card-foreground">{score.value}%</span>
            </div>
            <Progress value={score.value} className="h-2 bg-muted" />
          </div>
        ))}

        <div className="pt-2 space-y-2">
          <Button 
            size="lg" 
            onClick={handleStartExercise}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Brain className="h-4 w-4 mr-2" />
            Take Memory Exercise
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Last test: 3 days ago
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
