import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { 
  Brain, 
  Heart, 
  TrendingUp, 
  MessageSquare, 
  Activity,
  FileText,
  BarChart3
} from 'lucide-react';

interface SpeechAnalysisData {
  acoustic_features: {
    pitch_mean: number;
    speech_rate: number;
    pause_ratio: number;
  };
  emotion: {
    dominant_emotion: string;
    confidence: number;
    VSI: number;
  };
  linguistic: {
    lexical_diversity: number;
    sentiment: string;
    coherence: number;
    transcript: string;
  };
  scores: {
    CCS: number;
    ATS: number;
    SNI: number;
    risk_band: string;
  };
  insights: string;
}

interface SpeechAnalysisResultsProps {
  data: SpeechAnalysisData;
  onNewAnalysis: () => void;
}

export const SpeechAnalysisResults: React.FC<SpeechAnalysisResultsProps> = ({ data, onNewAnalysis }) => {
  const getRiskColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case 'low': return 'text-green-700 border-green-300 bg-green-50';
      case 'medium': return 'text-yellow-700 border-yellow-300 bg-yellow-50';
      case 'high': return 'text-red-700 border-red-300 bg-red-50';
      default: return 'text-gray-700 border-gray-300 bg-gray-50';
    }
  };

  const getEmotionColor = (emotion: string) => {
    const emotionMap: Record<string, string> = {
      happy: 'bg-green-500',
      sad: 'bg-blue-500',
      anxious: 'bg-yellow-500',
      angry: 'bg-red-500',
      neutral: 'bg-gray-500',
      apathetic: 'bg-slate-500'
    };
    return emotionMap[emotion.toLowerCase()] || 'bg-purple-500';
  };

  return (
    <div className="space-y-6">
      {/* Speech Neuro Index */}
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-pink-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-700">
            <Brain className="h-6 w-6" />
            Speech Neuro Index (SNI)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-5xl font-bold text-purple-700 mb-2">
                {(data.scores.SNI * 100).toFixed(1)}
              </div>
              <Badge className={getRiskColor(data.scores.risk_band)}>
                {data.scores.risk_band.toUpperCase()} RISK
              </Badge>
            </div>
            <Progress value={data.scores.SNI * 100} className="h-3" />
          </div>
        </CardContent>
      </Card>

      {/* Component Scores */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Cognitive Coherence Score (CCS)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-3xl font-bold text-blue-600">
                {data.scores.CCS}
              </div>
              <Progress value={data.scores.CCS} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Measures linguistic structure and thought organization
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Heart className="h-4 w-4" />
              Affective Tone Score (ATS)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-3xl font-bold text-pink-600">
                {data.scores.ATS}
              </div>
              <Progress value={data.scores.ATS} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Reflects emotional expression and prosodic patterns
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Emotion Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Emotional State Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Dominant Emotion</span>
            <Badge className={`${getEmotionColor(data.emotion.dominant_emotion)} text-white`}>
              {data.emotion.dominant_emotion.toUpperCase()}
            </Badge>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Confidence</span>
              <span className="font-semibold">{(data.emotion.confidence * 100).toFixed(1)}%</span>
            </div>
            <Progress value={data.emotion.confidence * 100} />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Vocal Stress Index (VSI)</span>
              <span className="font-semibold">{(data.emotion.VSI * 100).toFixed(1)}%</span>
            </div>
            <Progress value={data.emotion.VSI * 100} />
            <p className="text-xs text-muted-foreground">
              Derived from pitch instability and energy variance
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Acoustic Features */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Acoustic Features
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {data.acoustic_features.pitch_mean.toFixed(1)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Pitch (Hz)
              </div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {data.acoustic_features.speech_rate}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Speech Rate (wpm)
              </div>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {(data.acoustic_features.pause_ratio * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Pause Ratio
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Linguistic Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Linguistic Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-muted-foreground">Lexical Diversity</div>
              <div className="text-2xl font-bold text-blue-600">
                {(data.linguistic.lexical_diversity * 100).toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Coherence</div>
              <div className="text-2xl font-bold text-green-600">
                {data.linguistic.coherence}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Sentiment</div>
              <Badge variant="outline" className="text-sm">
                {data.linguistic.sentiment}
              </Badge>
            </div>
          </div>

          {data.linguistic.transcript && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4" />
                <span className="text-sm font-semibold">Transcript</span>
              </div>
              <p className="text-sm text-muted-foreground italic">
                "{data.linguistic.transcript}"
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Button */}
      <div className="flex justify-center">
        <Button onClick={onNewAnalysis} size="lg">
          Perform New Analysis
        </Button>
      </div>
    </div>
  );
};
