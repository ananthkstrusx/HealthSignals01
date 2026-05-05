import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Activity, 
  Heart, 
  Play, 
  Pause,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle,
  Zap
} from 'lucide-react';

interface ECGAnalysisResult {
  arrhythmia: {
    detected: boolean;
    type: string;
    confidence: number;
    significance: string;
  };
  ischemia: {
    detected: boolean;
    severity: string;
    probability: number;
  };
  hrv: {
    sdnn: number;
    rmssd: number;
    lfHfRatio: number;
    autonomicBalance: string;
    riskLevel: string;
  };
}

export const ECGAnalysisPanel: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ECGAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const startRecording = () => {
    setIsRecording(true);
    // Simulate recording for 30 seconds
    setTimeout(() => {
      setIsRecording(false);
      analyzeECG();
    }, 5000);
  };

  const stopRecording = () => {
    setIsRecording(false);
    analyzeECG();
  };

  const analyzeECG = async () => {
    setIsAnalyzing(true);
    
    // Simulate analysis
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    setAnalysisResult({
      arrhythmia: {
        detected: true,
        type: 'Premature Atrial Contractions (PACs)',
        confidence: 87,
        significance: 'Mild - Monitor closely'
      },
      ischemia: {
        detected: false,
        severity: 'None',
        probability: 12
      },
      hrv: {
        sdnn: 45.2,
        rmssd: 32.1,
        lfHfRatio: 2.3,
        autonomicBalance: 'Moderate sympathetic dominance',
        riskLevel: 'Moderate'
      }
    });
    
    setIsAnalyzing(false);
  };

  return (
    <div className="space-y-6">
      {/* ECG Recording Control */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-united-navy dark:text-united-gold" />
            ECG Recording & Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-center space-x-4">
            {!isRecording ? (
              <Button onClick={startRecording} className="flex items-center gap-2">
                <Play className="h-4 w-4" />
                Start ECG Recording
              </Button>
            ) : (
              <Button onClick={stopRecording} variant="destructive" className="flex items-center gap-2">
                <Pause className="h-4 w-4" />
                Stop Recording
              </Button>
            )}
            
            <Button variant="outline" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Upload ECG File
            </Button>
          </div>

          {isRecording && (
            <div className="text-center space-y-2">
              <div className="animate-pulse">
                <Activity className="h-8 w-8 text-red-500 mx-auto" />
              </div>
              <p className="text-sm text-muted-foreground">Recording ECG...</p>
              <Progress value={60} className="w-full" />
            </div>
          )}

          {isAnalyzing && (
            <div className="text-center space-y-2">
              <div className="animate-spin">
                <Zap className="h-8 w-8 text-united-navy dark:text-united-gold mx-auto" />
              </div>
              <p className="text-sm text-muted-foreground">Analyzing ECG with AI...</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {analysisResult && (
        <>
          {/* Arrhythmia Detection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-united-navy dark:text-united-gold" />
                Arrhythmia Detection
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">Detection Status</span>
                {analysisResult.arrhythmia.detected ? (
                  <Badge variant="destructive" className="flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Detected
                  </Badge>
                ) : (
                  <Badge variant="default" className="flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" />
                    Normal
                  </Badge>
                )}
              </div>

              {analysisResult.arrhythmia.detected && (
                <>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm">Type:</span>
                      <span className="text-sm font-medium">{analysisResult.arrhythmia.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Confidence:</span>
                      <span className="text-sm font-medium">{analysisResult.arrhythmia.confidence}%</span>
                    </div>
                    <Progress value={analysisResult.arrhythmia.confidence} className="h-2" />
                  </div>
                  
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800">
                      <strong>Clinical Significance:</strong> {analysisResult.arrhythmia.significance}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Ischemia Detection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-united-navy dark:text-united-gold" />
                Ischemia Detection
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">Ischemia Status</span>
                {analysisResult.ischemia.detected ? (
                  <Badge variant="destructive">Detected</Badge>
                ) : (
                  <Badge variant="default">Normal</Badge>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Probability:</span>
                  <span className="text-sm font-medium">{analysisResult.ischemia.probability}%</span>
                </div>
                <Progress value={analysisResult.ischemia.probability} className="h-2" />
              </div>

              {!analysisResult.ischemia.detected && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">
                    No signs of ischemia detected. Normal ST-segment and T-wave patterns.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* HRV Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-united-navy dark:text-united-gold" />
                Heart Rate Variability (HRV)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground">SDNN</span>
                  <div className="text-lg font-semibold">{analysisResult.hrv.sdnn} ms</div>
                </div>
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground">RMSSD</span>
                  <div className="text-lg font-semibold">{analysisResult.hrv.rmssd} ms</div>
                </div>
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground">LF/HF Ratio</span>
                  <div className="text-lg font-semibold">{analysisResult.hrv.lfHfRatio}</div>
                </div>
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground">Risk Level</span>
                  <Badge variant="outline">{analysisResult.hrv.riskLevel}</Badge>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Autonomic Balance:</strong> {analysisResult.hrv.autonomicBalance}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex space-x-4">
            <Button variant="outline" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Download Report
            </Button>
            <Button variant="outline">
              Share with Physician
            </Button>
          </div>
        </>
      )}
    </div>
  );
};