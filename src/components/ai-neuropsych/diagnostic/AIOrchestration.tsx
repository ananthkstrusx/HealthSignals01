import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, Sparkles, Target, AlertTriangle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

export const AIOrchestration: React.FC = () => {
  const fusionData = {
    cognitiveHealthIndex: 72,
    affectiveHealthIndex: 68,
    overallConfidence: 84,
    certaintyLevel: 'High Certainty',
    conflictingSignals: false
  };

  const modalityWeights = [
    { name: 'Facial', weight: 35, score: 68 },
    { name: 'Speech', weight: 30, score: 78 },
    { name: 'EEG', weight: 35, score: 70 }
  ];

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Orchestration & Fusion
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Multimodal integration engine
            </CardDescription>
          </div>
          <Badge variant="default" className="text-xs">
            v2.4.1
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 sm:space-y-6">
        {/* Composite Health Indices */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-1">
                <Brain className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">Cognitive Health</span>
              </div>
              <span className="font-bold">{fusionData.cognitiveHealthIndex}/100</span>
            </div>
            <Progress value={fusionData.cognitiveHealthIndex} className="h-2" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-1">
                <Target className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">Affective Health</span>
              </div>
              <span className="font-bold">{fusionData.affectiveHealthIndex}/100</span>
            </div>
            <Progress value={fusionData.affectiveHealthIndex} className="h-2" />
          </div>
        </div>

        {/* Modality Contributions */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold flex items-center gap-2">
            <span>Modality Contributions</span>
          </h4>
          {modalityWeights.map((modality, idx) => (
            <div key={idx} className="space-y-1">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-muted-foreground">
                  {modality.name} ({modality.weight}% weight)
                </span>
                <span className="font-medium">{modality.score}/100</span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary/60 transition-all duration-500"
                  style={{ width: `${modality.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Confidence & Certainty */}
        <div className="p-3 sm:p-4 rounded-lg bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Overall Confidence</span>
            <Badge variant={fusionData.overallConfidence >= 85 ? 'default' : 'secondary'}>
              {fusionData.certaintyLevel}
            </Badge>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Ensemble Model Probability</span>
              <span className="font-bold text-primary">{fusionData.overallConfidence}%</span>
            </div>
            <Progress value={fusionData.overallConfidence} className="h-2" />
          </div>
        </div>

        {/* Conflict Detection */}
        {fusionData.conflictingSignals && (
          <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-medium text-yellow-600 dark:text-yellow-400">
                  Conflicting Signals Detected
                </p>
                <p className="text-xs text-muted-foreground">
                  Some modalities show inconsistent patterns. Clinical review recommended.
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
