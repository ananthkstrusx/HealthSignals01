import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Brain, Sparkles, AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface AIAnalysisResult {
  cognitiveHealthScore: number;
  detectedEvents: string[];
  cognitiveState: {
    attention: number;
    focus: number;
    stress: number;
    fatigue: number;
  };
  emotionArousal: {
    valence: number;
    arousal: number;
  };
  anomalies: Array<{
    type: string;
    confidence: number;
    severity: 'low' | 'medium' | 'high';
  }>;
  interpretation: string;
}

interface EEGAIAnalysisProps {
  analysisResult: AIAnalysisResult;
}

export const EEGAIAnalysis: React.FC<EEGAIAnalysisProps> = ({ analysisResult }) => {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'bg-blue-500/10 text-blue-700 dark:text-blue-400';
      case 'medium': return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400';
      case 'high': return 'bg-red-500/10 text-red-700 dark:text-red-400';
      default: return 'bg-gray-500/10 text-gray-700 dark:text-gray-400';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-green-600 dark:text-green-400';
    if (score >= 50) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  return (
    <div className="space-y-4">
      {/* Overall Score */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
            AI Cognitive Health Analysis
          </CardTitle>
          <CardDescription className="text-sm">
            Automated EEG interpretation and insights
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="text-center p-4 sm:p-6 rounded-lg bg-gradient-to-br from-primary/5 to-primary/10">
              <p className="text-sm text-muted-foreground mb-2">Cognitive Health Score</p>
              <p className={`text-4xl sm:text-5xl font-bold ${getScoreColor(analysisResult.cognitiveHealthScore)}`}>
                {analysisResult.cognitiveHealthScore}
                <span className="text-xl text-muted-foreground">/100</span>
              </p>
              <Progress value={analysisResult.cognitiveHealthScore} className="mt-4" />
            </div>

            {/* Detected Events */}
            {analysisResult.detectedEvents.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Key Detected Events:</p>
                <div className="flex flex-wrap gap-2">
                  {analysisResult.detectedEvents.map((event, index) => (
                    <Badge key={index} variant="secondary">
                      {event}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Cognitive State Metrics */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Brain className="h-4 w-4 sm:h-5 sm:w-5" />
            Cognitive State Estimation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(analysisResult.cognitiveState).map(([key, value]) => (
              <div key={key} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium capitalize">{key}</span>
                  <span className="text-sm font-semibold">{value}%</span>
                </div>
                <Progress value={value} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Emotion & Arousal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Emotional Valence</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <p className="text-3xl font-bold">{analysisResult.emotionArousal.valence}%</p>
              <Progress value={analysisResult.emotionArousal.valence} className="mt-3" />
              <p className="text-xs text-muted-foreground mt-2">
                {analysisResult.emotionArousal.valence > 50 ? 'Positive' : 'Neutral/Negative'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Arousal Level</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <p className="text-3xl font-bold">{analysisResult.emotionArousal.arousal}%</p>
              <Progress value={analysisResult.emotionArousal.arousal} className="mt-3" />
              <p className="text-xs text-muted-foreground mt-2">
                {analysisResult.emotionArousal.arousal > 70 ? 'High' : 
                 analysisResult.emotionArousal.arousal > 40 ? 'Moderate' : 'Low'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Anomaly Detection */}
      {analysisResult.anomalies.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5" />
              Detected Anomalies
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analysisResult.anomalies.map((anomaly, index) => (
                <Alert key={index} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium mb-1">{anomaly.type}</p>
                      <p className="text-xs text-muted-foreground">
                        Confidence: {(anomaly.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                    <Badge className={getSeverityColor(anomaly.severity)} variant="secondary">
                      {anomaly.severity}
                    </Badge>
                  </div>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Interpretation */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5" />
            Clinical Interpretation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription className="text-sm leading-relaxed">
              {analysisResult.interpretation}
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
};
