import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Brain, Eye, Activity, Smile } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface CognitiveTabProps {
  userId?: string;
  readOnly?: boolean;
}

export const CognitiveTab: React.FC<CognitiveTabProps> = ({ userId: propUserId, readOnly = false }) => {
  const { user } = useAuth();
  const effectiveUserId = propUserId || user?.id;
  const [cognitiveData, setCognitiveData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!effectiveUserId) return;
      
      try {
        // Legacy vitalFusionStorage removed - data from AcuVital pipeline
        setCognitiveData(null);
      } catch (error) {
        console.error('Error loading cognitive data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    const handleUpdate = () => loadData();
    window.addEventListener('vitalfusion-pipeline-complete', handleUpdate);
    return () => window.removeEventListener('vitalfusion-pipeline-complete', handleUpdate);
  }, [effectiveUserId]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Cognitive Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading cognitive data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!cognitiveData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Cognitive Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No cognitive scan data available yet. Complete an AI health scan to see your cognitive metrics.</p>
        </CardContent>
      </Card>
    );
  }

  const metrics = [
    { 
      label: 'Attention', 
      value: (cognitiveData.attention || 0) * 100, 
      icon: Eye,
      description: 'Focus and concentration level'
    },
    { 
      label: 'Alertness', 
      value: (cognitiveData.alertness || 0) * 100, 
      icon: Activity,
      description: 'Overall mental alertness'
    },
    { 
      label: 'Mood', 
      value: (cognitiveData.mood || 0) * 100, 
      icon: Smile,
      description: 'Emotional state assessment'
    },
    { 
      label: 'Fatigue Level', 
      value: (cognitiveData.fatigue || 0) * 100, 
      icon: Activity,
      description: 'Mental and physical tiredness',
      inverted: true
    },
  ];

  const advancedMetrics = [
    { label: 'Gaze Stability', value: cognitiveData.gazeStability || 0, unit: 'score' },
    { label: 'Blink Rate', value: cognitiveData.blinkRate || 0, unit: 'blinks/min' },
    { label: 'Expression Asymmetry', value: cognitiveData.expressionAsymmetry || 0, unit: 'index' },
  ];

  const getScoreColor = (value: number, inverted: boolean = false) => {
    const effectiveValue = inverted ? 100 - value : value;
    if (effectiveValue >= 70) return 'bg-success';
    if (effectiveValue >= 50) return 'bg-warning';
    return 'bg-destructive';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-united-navy dark:text-united-gold" />
          Cognitive Metrics
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Real-time cognitive state analysis from facial biomarkers
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          {metrics.map((metric, index) => {
            const IconComponent = metric.icon;
            return (
              <div key={index} className="space-y-2">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <IconComponent className="h-4 w-4 text-united-navy dark:text-united-gold" />
                    <div>
                      <p className="font-medium text-sm">{metric.label}</p>
                      <p className="text-xs text-muted-foreground">{metric.description}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-foreground">
                    {metric.value.toFixed(0)}%
                  </span>
                </div>
                <Progress 
                  value={metric.value} 
                  className={`h-2 ${getScoreColor(metric.value, metric.inverted)}`}
                />
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t">
          <h4 className="font-medium text-sm mb-3">Advanced Cognitive Biomarkers</h4>
          <div className="grid grid-cols-3 gap-3">
            {advancedMetrics.map((metric, index) => (
              <div key={index} className="p-3 bg-muted/50 rounded-lg text-center">
                <p className="text-xs text-muted-foreground mb-1">{metric.label}</p>
                <p className="text-lg font-bold text-foreground">
                  {typeof metric.value === 'number' ? metric.value.toFixed(2) : 'N/A'}
                </p>
                <p className="text-xs text-muted-foreground">{metric.unit}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 bg-info/10 border border-info/20 rounded-lg">
          <p className="text-sm text-info-foreground">
            ℹ️ Cognitive metrics are derived from facial micro-expressions, eye movements, 
            and behavioral patterns captured during the scan.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default CognitiveTab;
