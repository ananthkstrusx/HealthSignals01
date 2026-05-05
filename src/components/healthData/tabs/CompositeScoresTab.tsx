import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Zap, Heart, Brain, Activity, Wind, Calendar } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface CompositeScoresTabProps {
  userId?: string;
  readOnly?: boolean;
}

export const CompositeScoresTab: React.FC<CompositeScoresTabProps> = ({ userId: propUserId, readOnly = false }) => {
  const { user } = useAuth();
  const effectiveUserId = propUserId || user?.id;
  const [compositeData, setCompositeData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!effectiveUserId) return;
      
      try {
        // Legacy vitalFusionStorage removed - data from AcuVital pipeline
        setCompositeData(null);
      } catch (error) {
        console.error('Error loading composite scores:', error);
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
            <Zap className="h-5 w-5" />
            Composite Health Scores
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading composite scores...</p>
        </CardContent>
      </Card>
    );
  }

  if (!compositeData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Composite Health Scores
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No composite score data available yet. Complete an AI health scan to see your comprehensive health indices.</p>
        </CardContent>
      </Card>
    );
  }

  const scores = [
    {
      label: 'Cardiometabolic Index',
      value: compositeData.cardiometabolicIndex?.value || 0,
      confidence: compositeData.cardiometabolicIndex?.confidence || 0,
      icon: Heart,
      color: 'text-red-500',
      description: 'Overall heart and metabolic health'
    },
    {
      label: 'Cognitive Health Index',
      value: compositeData.cognitiveHealthIndex?.value || 0,
      confidence: compositeData.cognitiveHealthIndex?.confidence || 0,
      icon: Brain,
      color: 'text-purple-500',
      description: 'Mental clarity and brain function'
    },
    {
      label: 'Stress Recovery Score',
      value: compositeData.stressRecoveryScore?.value || 0,
      confidence: compositeData.stressRecoveryScore?.confidence || 0,
      icon: Activity,
      color: 'text-blue-500',
      description: 'Resilience and stress adaptation'
    },
    {
      label: 'Respiratory Health Score',
      value: compositeData.respiratoryHealthScore?.value || 0,
      confidence: compositeData.respiratoryHealthScore?.confidence || 0,
      icon: Wind,
      color: 'text-cyan-500',
      description: 'Lung function and oxygen efficiency'
    },
    {
      label: 'Vascular Age',
      value: compositeData.vascularAge?.value || 0,
      confidence: compositeData.vascularAge?.confidence || 0,
      icon: Calendar,
      color: 'text-orange-500',
      description: 'Biological age of blood vessels',
      isAge: true
    },
  ];

  const getScoreColor = (value: number) => {
    if (value >= 80) return 'bg-success';
    if (value >= 60) return 'bg-warning';
    return 'bg-destructive';
  };

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 0.85) return { label: 'High Confidence', variant: 'default' as const };
    if (confidence >= 0.70) return { label: 'Moderate Confidence', variant: 'secondary' as const };
    return { label: 'Low Confidence', variant: 'outline' as const };
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-united-navy dark:text-united-gold" />
          Composite Health Scores
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Multi-modal fusion indices combining multiple biomarkers
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {scores.map((score, index) => {
          const IconComponent = score.icon;
          const confidenceBadge = getConfidenceBadge(score.confidence);
          
          return (
            <div key={index} className="space-y-3 p-4 bg-muted/30 rounded-lg">
              <div className="flex justify-between items-start">
                <div className="flex items-start gap-3">
                  <IconComponent className={`h-5 w-5 ${score.color} flex-shrink-0 mt-1`} />
                  <div>
                    <p className="font-medium text-sm">{score.label}</p>
                    <p className="text-xs text-muted-foreground">{score.description}</p>
                  </div>
                </div>
                <Badge variant={confidenceBadge.variant} className="text-xs">
                  {confidenceBadge.label}
                </Badge>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-foreground">
                    {score.value.toFixed(0)}{score.isAge ? ' years' : '/100'}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Confidence: {(score.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                
                {!score.isAge && (
                  <Progress 
                    value={score.value} 
                    className={`h-2 ${getScoreColor(score.value)}`}
                  />
                )}
              </div>
            </div>
          );
        })}

        <div className="p-4 bg-united-navy/5 border border-united-navy/20 rounded-lg">
          <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
            <Zap className="h-4 w-4 text-united-navy dark:text-united-gold" />
            About Composite Scores
          </h4>
          <p className="text-sm text-muted-foreground">
            These indices use proprietary algorithms to combine multiple biomarkers, 
            providing a holistic view of specific health domains. Higher scores indicate 
            better health in each category (except Vascular Age, where lower is better).
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default CompositeScoresTab;
