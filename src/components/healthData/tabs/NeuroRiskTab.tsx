import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, AlertTriangle, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface NeuroRiskTabProps {
  userId?: string;
  readOnly?: boolean;
}

export const NeuroRiskTab: React.FC<NeuroRiskTabProps> = ({ userId: propUserId, readOnly = false }) => {
  const { user } = useAuth();
  const effectiveUserId = propUserId || user?.id;
  const [neuroData, setNeuroData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!effectiveUserId) return;
      
      try {
        const { data: outputs } = await supabase
          .from('acuvital_outputs')
          .select('value, confidence_score, metric_type')
          .eq('user_id', effectiveUserId)
          .eq('domain', 'neuro')
          .order('created_at', { ascending: false })
          .limit(4);
        if (outputs && outputs.length > 0) {
          const neuro: any = {};
          outputs.forEach((o: any) => { neuro[o.metric_type] = o.value; });
          setNeuroData(neuro);
        }
      } catch (error) {
        console.error('Error loading neuro-risk data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    const handleUpdate = () => loadData();
    window.addEventListener('vitalfusion-pipeline-complete', handleUpdate);
    return () => window.removeEventListener('vitalfusion-pipeline-complete', handleUpdate);
  }, [effectiveUserId]);

  const getRiskLevel = (value: number) => {
    if (value < 20) return { label: 'Low Risk', color: 'bg-success' };
    if (value < 40) return { label: 'Moderate Risk', color: 'bg-warning' };
    return { label: 'Elevated Risk', color: 'bg-destructive' };
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Neurodegenerative Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading neuro-risk data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!neuroData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Neurodegenerative Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No neuro-risk scan data available yet. Complete an AI health scan to see your neurodegenerative risk assessment.</p>
        </CardContent>
      </Card>
    );
  }

  const riskFactors = [
    { 
      label: "Alzheimer's Risk", 
      value: neuroData.alzheimersRisk || 0,
      description: "Based on attention, gaze stability, and facial expression analysis"
    },
    { 
      label: "Parkinson's Risk", 
      value: neuroData.parkinsonsRisk || 0,
      description: "Based on blink rate, tremor detection, and motor function"
    },
    { 
      label: "Dementia Risk", 
      value: neuroData.dementiaRisk || 0,
      description: "Based on cognitive sync, memory proxies, and speech patterns"
    },
    { 
      label: "Overall Neurodegenerative Index", 
      value: neuroData.neurodegenerativeIndex || 0,
      description: "Composite score of all neurodegenerative risk factors"
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-united-navy dark:text-united-gold" />
          Neurodegenerative Risk Assessment
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          AI-powered early detection screening using facial biomarkers
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {riskFactors.map((factor, index) => {
          const riskLevel = getRiskLevel(factor.value);
          return (
            <div key={index} className="space-y-2">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-medium text-sm">{factor.label}</p>
                  <p className="text-xs text-muted-foreground">{factor.description}</p>
                </div>
                <Badge variant={factor.value >= 40 ? 'destructive' : factor.value >= 20 ? 'secondary' : 'default'}>
                  {riskLevel.label}
                </Badge>
              </div>
              <div className="flex items-center gap-3">
                <Progress value={factor.value} className="flex-1" />
                <span className="text-sm font-bold text-foreground min-w-[60px] text-right">
                  {factor.value.toFixed(1)}%
                </span>
              </div>
            </div>
          );
        })}

        <div className="mt-6 p-4 bg-warning/10 border border-warning/20 rounded-lg flex gap-3">
          <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="text-sm font-medium text-warning-foreground">
              Important Screening Notice
            </p>
            <p className="text-sm text-muted-foreground">
              These risk assessments are for screening purposes only and are not diagnostic. 
              Elevated risk scores do not confirm disease presence. Consult a neurologist 
              for comprehensive evaluation and clinical testing.
            </p>
          </div>
        </div>

        <div className="p-3 bg-info/10 border border-info/20 rounded-lg flex gap-2">
          <Info className="h-4 w-4 text-info flex-shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground">
            Risk calculations use proprietary algorithms analyzing gaze patterns, blink rates, 
            facial symmetry, and cognitive biomarkers.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default NeuroRiskTab;
