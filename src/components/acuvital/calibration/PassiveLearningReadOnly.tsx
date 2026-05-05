/**
 * PassiveLearningReadOnly
 * 
 * Read-only view of passive learning status with learning extent
 * and improvement suggestions. No user input - purely informational.
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, 
  Brain,
  Clock,
  Activity,
  Target,
  Lightbulb,
  CheckCircle2,
  Circle
} from 'lucide-react';

interface LearningMetric {
  name: string;
  scansRequired: number;
  currentScans: number;
  isUnlocked: boolean;
}

interface Suggestion {
  text: string;
  priority: 'high' | 'medium' | 'low';
}

export function PassiveLearningReadOnly() {
  // Simulated learning metrics - in production, these would come from scan history
  const learningMetrics: LearningMetric[] = useMemo(() => [
    { name: 'Heart Rate Patterns', scansRequired: 5, currentScans: 8, isUnlocked: true },
    { name: 'Blood Pressure Trends', scansRequired: 10, currentScans: 8, isUnlocked: false },
    { name: 'HRV Baseline', scansRequired: 7, currentScans: 8, isUnlocked: true },
    { name: 'Metabolic Profile', scansRequired: 15, currentScans: 8, isUnlocked: false },
    { name: 'Circadian Patterns', scansRequired: 20, currentScans: 8, isUnlocked: false },
  ], []);

  // Learning suggestions
  const suggestions: Suggestion[] = useMemo(() => [
    { text: 'Complete 2 more scans to unlock Blood Pressure Trends learning', priority: 'high' },
    { text: 'Scan at different times of day to improve Circadian Pattern detection', priority: 'medium' },
    { text: 'Consistent daily scans accelerate personalization', priority: 'low' },
  ], []);

  // Calculate overall learning progress
  const totalRequired = learningMetrics.reduce((sum, m) => sum + m.scansRequired, 0);
  const totalAchieved = learningMetrics.reduce((sum, m) => sum + Math.min(m.currentScans, m.scansRequired), 0);
  const overallProgress = Math.round((totalAchieved / totalRequired) * 100);

  const unlockedCount = learningMetrics.filter(m => m.isUnlocked).length;

  const getPriorityColor = (priority: 'high' | 'medium' | 'low') => {
    switch (priority) {
      case 'high': return 'bg-amber-100 border-amber-300 text-amber-800';
      case 'medium': return 'bg-blue-50 border-blue-200 text-blue-800';
      case 'low': return 'bg-muted border-muted text-muted-foreground';
    }
  };

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-100">
              <Brain className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <CardTitle className="text-lg text-united-navy">Passive Learning</CardTitle>
              <CardDescription className="text-xs">
                AI personalization from your scan history (read-only)
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="bg-purple-100 text-purple-700 border-purple-300">
            <TrendingUp className="h-3 w-3 mr-1" />
            {unlockedCount}/{learningMetrics.length} Unlocked
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Overall Learning Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-united-navy">Learning Extent</span>
            <span className="text-purple-600 font-bold">{overallProgress}%</span>
          </div>
          <Progress 
            value={overallProgress} 
            className="h-3 bg-purple-100"
          />
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>Based on {learningMetrics[0].currentScans} total scans</span>
          </div>
        </div>

        {/* Learning Metrics */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-united-navy">Learning Categories:</p>
          <div className="grid gap-1.5">
            {learningMetrics.map((metric) => {
              const progress = Math.min((metric.currentScans / metric.scansRequired) * 100, 100);
              
              return (
                <div 
                  key={metric.name}
                  className={`flex items-center gap-2 p-2 rounded-lg ${
                    metric.isUnlocked 
                      ? 'bg-green-50 border border-green-200' 
                      : 'bg-muted/30 border border-muted'
                  }`}
                >
                  {metric.isUnlocked ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-medium ${
                        metric.isUnlocked ? 'text-green-800' : 'text-muted-foreground'
                      }`}>
                        {metric.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {Math.min(metric.currentScans, metric.scansRequired)}/{metric.scansRequired} scans
                      </span>
                    </div>
                    <Progress 
                      value={progress} 
                      className={`h-1 mt-1 ${metric.isUnlocked ? 'bg-green-200' : 'bg-muted'}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Suggestions */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-united-gold" />
            <p className="text-sm font-medium text-united-navy">Suggestions</p>
          </div>
          <div className="space-y-1.5">
            {suggestions.map((suggestion, idx) => (
              <div 
                key={idx}
                className={`p-2 rounded-lg border text-xs ${getPriorityColor(suggestion.priority)}`}
              >
                {suggestion.text}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default PassiveLearningReadOnly;
