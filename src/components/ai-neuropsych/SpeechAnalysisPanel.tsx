
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Mic, Upload, Brain, TrendingUp, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ProsodyFeatures {
  pitchMean: number;
  pitchVariance: number;
  pitchRange: number;
  intensityMean: number;
  pauseCount: number;
  speechRate: number;
}

interface SpeechAnalysisResult {
  prosodyFeatures: ProsodyFeatures;
  emotionalTone: {
    valence: number; // -1 to 1
    arousal: number; // 0 to 1
    dominance: number; // 0 to 1
  };
  linguisticMarkers: {
    depressiveWords: string[];
    anxietyWords: string[];
    cognitiveLoad: number;
  };
  fairnessAnalysis: {
    dialectScore: number;
    biasRisk: 'low' | 'medium' | 'high';
    mitigationApplied: boolean;
  };
  modelConfidence: number;
  clinicalInterpretation: string;
}

const SpeechAnalysisPanel: React.FC = () => {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<SpeechAnalysisResult | null>(null);
  const [processing, setProcessing] = useState(false);

  const startRecording = () => {
    setIsRecording(true);
    toast({
      title: "Recording Started",
      description: "Speak naturally for 2-3 minutes for optimal analysis",
    });
    
    // Simulate recording for demo
    setTimeout(() => {
      setIsRecording(false);
      processAudio();
    }, 5000);
  };

  const processAudio = async () => {
    setProcessing(true);
    
    // Simulate speech analysis processing
    setTimeout(() => {
      const mockResult: SpeechAnalysisResult = {
        prosodyFeatures: {
          pitchMean: 142.5,
          pitchVariance: 28.3,
          pitchRange: 85.2,
          intensityMean: 65.4,
          pauseCount: 12,
          speechRate: 145.8
        },
        emotionalTone: {
          valence: -0.3,
          arousal: 0.7,
          dominance: 0.4
        },
        linguisticMarkers: {
          depressiveWords: ['difficult', 'tired', 'overwhelmed'],
          anxietyWords: ['worried', 'anxious'],
          cognitiveLoad: 7.2
        },
        fairnessAnalysis: {
          dialectScore: 0.85,
          biasRisk: 'low',
          mitigationApplied: true
        },
        modelConfidence: 0.87,
        clinicalInterpretation: "Speech patterns suggest mild depressive indicators with moderate anxiety markers. Prosodic features show reduced pitch variance and increased pause frequency, consistent with mood-related changes."
      };
      
      setAnalysisResult(mockResult);
      setProcessing(false);
      
      toast({
        title: "Analysis Complete",
        description: "Speech analysis completed with 87% confidence",
      });
    }, 3000);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      toast({
        title: "File Uploaded",
        description: `Processing ${file.name}...`,
      });
      processAudio();
    }
  };

  return (
    <div className="space-y-6">
      {/* Recording Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="h-5 w-5" />
            Speech Data Collection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Button
              onClick={startRecording}
              disabled={isRecording || processing}
              className="flex items-center gap-2"
            >
              <Mic className="h-4 w-4" />
              {isRecording ? 'Recording...' : 'Start Recording'}
            </Button>
            
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileUpload}
                className="text-sm"
                disabled={processing}
              />
            </div>
          </div>
          
          {processing && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 animate-pulse" />
                <span className="text-sm">Processing with PyTorch models...</span>
              </div>
              <Progress value={65} className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {analysisResult && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Prosodic Features */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Prosodic Features Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Pitch Mean</label>
                  <div className="text-2xl font-bold">{analysisResult.prosodyFeatures.pitchMean} Hz</div>
                  <Badge variant="outline">Normal Range</Badge>
                </div>
                <div>
                  <label className="text-sm font-medium">Speech Rate</label>
                  <div className="text-2xl font-bold">{analysisResult.prosodyFeatures.speechRate} WPM</div>
                  <Badge variant="secondary">Slightly Elevated</Badge>
                </div>
                <div>
                  <label className="text-sm font-medium">Pause Count</label>
                  <div className="text-2xl font-bold">{analysisResult.prosodyFeatures.pauseCount}</div>
                  <Badge variant="destructive">Increased</Badge>
                </div>
                <div>
                  <label className="text-sm font-medium">Intensity</label>
                  <div className="text-2xl font-bold">{analysisResult.prosodyFeatures.intensityMean} dB</div>
                  <Badge variant="outline">Normal</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Emotional Tone */}
          <Card>
            <CardHeader>
              <CardTitle>Emotional Tone Analysis</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Valence</span>
                    <span>{analysisResult.emotionalTone.valence}</span>
                  </div>
                  <Progress value={(analysisResult.emotionalTone.valence + 1) * 50} className="h-2" />
                  <p className="text-xs text-muted-foreground">Slightly negative emotional tone</p>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Arousal</span>
                    <span>{analysisResult.emotionalTone.arousal}</span>
                  </div>
                  <Progress value={analysisResult.emotionalTone.arousal * 100} className="h-2" />
                  <p className="text-xs text-muted-foreground">Elevated emotional activation</p>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Dominance</span>
                    <span>{analysisResult.emotionalTone.dominance}</span>
                  </div>
                  <Progress value={analysisResult.emotionalTone.dominance * 100} className="h-2" />
                  <p className="text-xs text-muted-foreground">Reduced sense of control</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Linguistic Markers */}
          <Card>
            <CardHeader>
              <CardTitle>Linguistic Markers</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Depressive Markers</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {analysisResult.linguisticMarkers.depressiveWords.map((word, index) => (
                    <Badge key={index} variant="destructive">{word}</Badge>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium">Anxiety Markers</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {analysisResult.linguisticMarkers.anxietyWords.map((word, index) => (
                    <Badge key={index} variant="secondary">{word}</Badge>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium">Cognitive Load Score</label>
                <div className="text-2xl font-bold">{analysisResult.linguisticMarkers.cognitiveLoad}/10</div>
                <Badge variant="outline">Elevated</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Fairness Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Fairness & Bias Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Dialect Score</label>
                  <div className="text-2xl font-bold">{analysisResult.fairnessAnalysis.dialectScore}</div>
                  <Badge variant="outline">Standard</Badge>
                </div>
                <div>
                  <label className="text-sm font-medium">Bias Risk</label>
                  <div className="text-2xl font-bold capitalize">{analysisResult.fairnessAnalysis.biasRisk}</div>
                  <Badge variant={analysisResult.fairnessAnalysis.biasRisk === 'low' ? 'default' : 'destructive'}>
                    {analysisResult.fairnessAnalysis.mitigationApplied ? 'Mitigated' : 'Raw'}
                  </Badge>
                </div>
              </div>
              
              {analysisResult.fairnessAnalysis.mitigationApplied && (
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-800">
                    ✓ Bias mitigation algorithms applied to ensure equitable assessment across demographics
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Clinical Interpretation */}
      {analysisResult && (
        <Card>
          <CardHeader>
            <CardTitle>Clinical Interpretation</CardTitle>
            <Badge className="w-fit">Confidence: {Math.round(analysisResult.modelConfidence * 100)}%</Badge>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed">
              {analysisResult.clinicalInterpretation}
            </p>
            
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Key Contributing Factors:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Increased pause frequency (indicating cognitive processing delays)</li>
                <li>• Reduced pitch variance (associated with mood flattening)</li>
                <li>• Presence of depressive linguistic markers</li>
                <li>• Elevated arousal with negative valence pattern</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SpeechAnalysisPanel;
