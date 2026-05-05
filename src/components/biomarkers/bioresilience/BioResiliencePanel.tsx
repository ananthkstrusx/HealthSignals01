import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Activity, Droplets, Zap, Shield } from 'lucide-react';

import { useBioResilienceReadings } from '@/hooks/biomarkers/useBioResilienceReadings';

interface BioResiliencePanelProps {
  userId?: string;
}

export const BioResiliencePanel: React.FC<BioResiliencePanelProps> = ({
  userId
}) => {
  const { latestReading, isLoading } = useBioResilienceReadings(userId);
  
  console.log('🔬 BioResiliencePanel - userId:', userId, 'latestReading:', latestReading, 'isLoading:', isLoading);
  const getAlertColor = (alert: string) => {
    switch (alert) {
      case 'normal':
      case 'optimal':
        return 'bg-green-500';
      case 'mild_risk':
      case 'elevated':
      case 'borderline':
        return 'bg-yellow-500';
      case 'red_flag':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getProgressColor = (value: number, isInverse = false) => {
    const threshold = isInverse ? 30 : 70;
    if (isInverse) {
      return value <= threshold ? 'bg-green-500' : value <= 50 ? 'bg-yellow-500' : 'bg-red-500';
    }
    return value >= threshold ? 'bg-green-500' : value >= 50 ? 'bg-yellow-500' : 'bg-red-500';
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Bio-Resilience Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-2 bg-muted rounded"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!latestReading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Bio-Resilience Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No bio-resilience data available. Complete a scan to see your wellness metrics.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Bio-Resilience Score
            <Badge className={getAlertColor(latestReading.bioresilience_alert)}>
              {latestReading.bioresilience_alert}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-2xl font-bold">{latestReading.bioresilience_score.toFixed(1)}</span>
              <span className="text-sm text-muted-foreground">/ 100</span>
            </div>
            <Progress 
              value={latestReading.bioresilience_score} 
              className="h-3"
            />
            <p className="text-sm text-muted-foreground">
              Overall resilience combining hydration, energy, and stress levels
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Droplets className="h-4 w-4 text-blue-500" />
              Hydration Index
              <Badge className={getAlertColor(latestReading.hydration_alert)}>
                {latestReading.hydration_alert}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-xl font-semibold">{latestReading.hydration_index_percent.toFixed(1)}%</span>
              </div>
              <Progress 
                value={latestReading.hydration_index_percent} 
                className="h-2"
              />
              <p className="text-xs text-muted-foreground">
                Optimal: ≥70% | Risk: &lt;60%
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Zap className="h-4 w-4 text-orange-500" />
              Fatigue Index
              <Badge className={getAlertColor(latestReading.fatigue_alert)}>
                {latestReading.fatigue_alert}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-xl font-semibold">{latestReading.fatigue_index_score.toFixed(1)}</span>
                <span className="text-xs text-muted-foreground">/ 10</span>
              </div>
              <Progress 
                value={(latestReading.fatigue_index_score / 10) * 100} 
                className="h-2"
              />
              <p className="text-xs text-muted-foreground">
                Normal: ≤4 | High: ≥7
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Activity className="h-4 w-4 text-red-500" />
              Stress Load
              <Badge className={getAlertColor(latestReading.stress_alert)}>
                {latestReading.stress_alert}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-xl font-semibold">{latestReading.stress_load_index.toFixed(1)}</span>
                <span className="text-xs text-muted-foreground">/ 100</span>
              </div>
              <Progress 
                value={latestReading.stress_load_index} 
                className="h-2"
              />
              <p className="text-xs text-muted-foreground">
                Normal: &lt;50 | High: ≥70
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-between items-center text-sm">
            <span>Signal Quality: <Badge variant="outline">{latestReading.signal_quality}</Badge></span>
            <span>Confidence: {(latestReading.confidence_score * 100).toFixed(1)}%</span>
            <span className="text-muted-foreground">
              {new Date(latestReading.scan_date).toLocaleDateString()}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};