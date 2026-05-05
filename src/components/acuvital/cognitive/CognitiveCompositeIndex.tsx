import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Brain, TrendingUp, TrendingDown, Minus, Shield, AlertTriangle } from 'lucide-react';
import { HistoryChart } from '@/components/acuvital/HistoryChart';
import { useAuth } from '@/contexts/AuthContext';
import { AIIndicatorBadge, AIDisclaimerBanner } from '@/components/ai';

interface CognitiveIndexProps {
  memoryIndex?: number;
  attentionIndex?: number;
  languageIndex?: number;
  executiveIndex?: number;
  userId?: string;
  readOnly?: boolean;
}

export const CognitiveCompositeIndex: React.FC<CognitiveIndexProps> = ({
  memoryIndex = 0,
  attentionIndex = 0,
  languageIndex = 0,
  executiveIndex = 0,
  userId,
  readOnly = false
}) => {
  const [compositeIndex, setCompositeIndex] = useState(0);
  const { user } = useAuth();
  const [historyData, setHistoryData] = useState<any>({
    attention: [],
    fatigue: [],
    mood: [],
    alertness: []
  });

  useEffect(() => {
    // Weighted formula: CCI = w1*Mi + w2*Ai + w3*Li + w4*Ei
    const weights = {
      memory: 0.30,
      attention: 0.25,
      language: 0.25,
      executive: 0.20
    };

    const cci = 
      weights.memory * memoryIndex +
      weights.attention * attentionIndex +
      weights.language * languageIndex +
      weights.executive * executiveIndex;

    setCompositeIndex(Math.round(cci));
  }, [memoryIndex, attentionIndex, languageIndex, executiveIndex]);

  // Load cognitive history
  useEffect(() => {
    const loadCognitiveHistory = async () => {
      const effectiveUserId = userId || user?.id;
      if (!effectiveUserId) return;

      try {
        // Legacy vitalFusionStorage removed — cognitive history not yet migrated to AcuVital pipeline
        console.log('[CognitiveCompositeIndex] Cognitive history loading placeholder for', effectiveUserId);
        setHistoryData({
          attention: [],
          fatigue: [],
          mood: [],
          alertness: []
        });
      } catch (error) {
        console.error('Error loading cognitive history:', error);
      }
    };

    loadCognitiveHistory();
  }, [userId, user?.id]);

  const getIndexColor = (value: number) => {
    if (value >= 80) return 'text-green-500';
    if (value >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getIndexBadge = (value: number) => {
    if (value >= 80) return { label: 'Excellent', variant: 'default' as const };
    if (value >= 60) return { label: 'Good', variant: 'secondary' as const };
    if (value >= 40) return { label: 'Fair', variant: 'outline' as const };
    return { label: 'Needs Attention', variant: 'destructive' as const };
  };

  const getTrendIcon = (value: number) => {
    if (value >= 70) return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (value >= 50) return <Minus className="h-4 w-4 text-yellow-500" />;
    return <TrendingDown className="h-4 w-4 text-red-500" />;
  };

  const badge = getIndexBadge(compositeIndex);

  return (
    <div className="space-y-4">
      {/* Composite Score */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              Cognitive Composite Index (CCI)
              <AIIndicatorBadge />
            </span>
            <Badge variant={badge.variant}>{badge.label}</Badge>
          </CardTitle>
          <CardDescription>
            Weighted composite score across all cognitive domains
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
              <Shield className="h-3 w-3 text-primary/70" />
              Estimated CCI Score (AI Indicator)
            </div>
            <div className="flex items-center justify-between">
              <span className={`text-4xl font-bold ${getIndexColor(compositeIndex)}`}>
                {compositeIndex}
              </span>
              <span className="text-sm text-muted-foreground">/ 100</span>
            </div>
            <Progress value={compositeIndex} className="h-2" />
            <AIDisclaimerBanner compact />
          </div>

          {/* Formula Display */}
          <div className="mt-4 p-3 bg-muted rounded-lg text-xs">
            <p className="font-mono">
              CCI = 0.30×M<sub>i</sub> + 0.25×A<sub>i</sub> + 0.25×L<sub>i</sub> + 0.20×E<sub>i</sub>
            </p>
            <p className="text-muted-foreground mt-1">
              Where M=Memory, A=Attention, L=Language, E=Executive Function
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Individual Indices */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cognitive Domain Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Memory Index */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Memory Index (M<sub>i</sub>)</span>
                {getTrendIcon(memoryIndex)}
              </div>
              <span className={`text-sm font-bold ${getIndexColor(memoryIndex)}`}>
                {memoryIndex}
              </span>
            </div>
            <Progress value={memoryIndex} className="h-1.5" />
            <p className="text-xs text-muted-foreground">
              Weight: 30% • Recall & retention capacity
            </p>
          </div>

          {/* Attention Index */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Attention Index (A<sub>i</sub>)</span>
                {getTrendIcon(attentionIndex)}
              </div>
              <span className={`text-sm font-bold ${getIndexColor(attentionIndex)}`}>
                {attentionIndex}
              </span>
            </div>
            <Progress value={attentionIndex} className="h-1.5" />
            <p className="text-xs text-muted-foreground">
              Weight: 25% • Focus & concentration
            </p>
          </div>

          {/* Language Index */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Language Index (L<sub>i</sub>)</span>
                {getTrendIcon(languageIndex)}
              </div>
              <span className={`text-sm font-bold ${getIndexColor(languageIndex)}`}>
                {languageIndex}
              </span>
            </div>
            <Progress value={languageIndex} className="h-1.5" />
            <p className="text-xs text-muted-foreground">
              Weight: 25% • Verbal fluency & comprehension
            </p>
          </div>

          {/* Executive Function Index */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Executive Function Index (E<sub>i</sub>)</span>
                {getTrendIcon(executiveIndex)}
              </div>
              <span className={`text-sm font-bold ${getIndexColor(executiveIndex)}`}>
                {executiveIndex}
              </span>
            </div>
            <Progress value={executiveIndex} className="h-1.5" />
            <p className="text-xs text-muted-foreground">
              Weight: 20% • Planning & problem-solving
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Cognitive Metrics History */}
      <div className="mt-8 space-y-4">
        <h3 className="text-lg font-semibold">Cognitive Metrics Over Time</h3>
        
        <div className="grid grid-cols-1 gap-4">
          <HistoryChart 
            title="Attention"
            data={historyData.attention}
            color="#3b82f6"
            unit="score"
            icon={<Brain className="h-4 w-4 text-blue-500" />}
          />
          <HistoryChart 
            title="Fatigue Level"
            data={historyData.fatigue}
            color="#f97316"
            unit="score"
            icon={<TrendingDown className="h-4 w-4 text-orange-500" />}
          />
          <HistoryChart 
            title="Mood"
            data={historyData.mood}
            color="#22c55e"
            unit="score"
            icon={<TrendingUp className="h-4 w-4 text-green-500" />}
          />
          <HistoryChart 
            title="Alertness"
            data={historyData.alertness}
            color="#a855f7"
            unit="score"
            icon={<Brain className="h-4 w-4 text-purple-500" />}
          />
        </div>
      </div>

      {/* Clinical Note */}
      <div className="p-3 bg-muted rounded-lg text-xs text-muted-foreground">
        <p>
          <strong>Note:</strong> Cognitive indices are normalized z-scores compared to age-matched cohorts.
          Scores ≥70 are considered within normal range. This assessment should be used as a screening tool
          and not as a diagnostic instrument.
        </p>
      </div>
    </div>
  );
};
