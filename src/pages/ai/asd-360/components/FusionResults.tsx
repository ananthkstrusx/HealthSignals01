import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Brain, Activity, TrendingUp, AlertCircle, CheckCircle, Clock, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface FusionResultsProps {
  sessionId: string | null;
  disabled?: boolean;
}

const FusionResults: React.FC<FusionResultsProps> = ({
  sessionId,
  disabled = false
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [fusionResults, setFusionResults] = useState<any>(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');

  const startAIAnalysis = async () => {
    if (!sessionId) {
      toast.error('No active session');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisProgress(0);
    setCurrentStep('Initializing multimodal fusion...');

    try {
      // Simulate progressive analysis steps
      const steps = [
        { progress: 20, step: 'Processing video features...' },
        { progress: 40, step: 'Analyzing audio patterns...' },
        { progress: 60, step: 'Extracting physiological signals...' },
        { progress: 80, step: 'Performing AI fusion...' },
        { progress: 90, step: 'Generating explanations...' },
        { progress: 100, step: 'Analysis complete!' }
      ];

      for (const { progress, step } of steps) {
        setAnalysisProgress(progress);
        setCurrentStep(step);
        await new Promise(resolve => setTimeout(resolve, 1500));
      }

      // Mock features for fusion
      const mockFeatures = {
        video_face: {
          eye_contact_frequency: 0.3,
          facial_expression_variety: 'limited',
          social_attention: 0.4
        },
        video_body: {
          repetitive_movements: 0.6,
          body_rocking: 0.3,
          hand_flapping: 0.7
        },
        video_hands: {
          stereotyped_gestures: 0.5,
          fine_motor_control: 0.4
        },
        audio: {
          prosody_variance: 0.3,
          speech_delays: 0.5,
          vocal_quality: 'atypical'
        },
        gait: {
          toe_walking: true,
          arm_swing_asymmetry: 0.4
        },
        rppg: {
          hrv_patterns: 'atypical',
          stress_indicators: 'elevated'
        }
      };

      // Call fusion edge function
      const { data: fusionData, error: fusionError } = await supabase.functions.invoke('asd-360-fusion', {
        body: {
          sessionId,
          features: mockFeatures
        }
      });

      if (fusionError) {
        throw fusionError;
      }

      setFusionResults(fusionData);
      toast.success('AI analysis completed successfully');
    } catch (error) {
      console.error('Error during AI analysis:', error);
      toast.error('AI analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRiskColor = (riskTier: string) => {
    switch (riskTier) {
      case 'low': return 'text-green-600 bg-green-50';
      case 'moderate': return 'text-yellow-600 bg-yellow-50';
      case 'high': return 'text-orange-600 bg-orange-50';
      case 'very_high': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  if (disabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI Fusion Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Please complete multimodal data capture first.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Multimodal AI Fusion Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!isAnalyzing && !fusionResults && (
            <div className="text-center space-y-4">
              <p className="text-muted-foreground">
                Ready to perform AI-powered multimodal fusion analysis on captured data.
              </p>
              <Button onClick={startAIAnalysis} className="w-full max-w-md">
                <Zap className="h-4 w-4 mr-2" />
                Start AI Analysis
              </Button>
            </div>
          )}

          {isAnalyzing && (
            <div className="space-y-4">
              <div className="text-center">
                <Activity className="h-8 w-8 mx-auto mb-2 animate-pulse text-primary" />
                <h3 className="font-medium">AI Analysis in Progress</h3>
                <p className="text-sm text-muted-foreground">{currentStep}</p>
              </div>
              <Progress value={analysisProgress} className="w-full" />
              <p className="text-center text-xs text-muted-foreground">
                {analysisProgress}% Complete
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {fusionResults && (
        <>
          {/* Risk Assessment Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Risk Assessment Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center space-y-2">
                  <div className="text-2xl font-bold">{(fusionResults.riskScore * 100).toFixed(1)}%</div>
                  <p className="text-sm text-muted-foreground">Overall Risk Score</p>
                </div>
                <div className="text-center space-y-2">
                  <Badge className={getRiskColor(fusionResults.riskTier)}>
                    {fusionResults.riskTier.replace('_', ' ').toUpperCase()}
                  </Badge>
                  <p className="text-sm text-muted-foreground">Risk Tier</p>
                </div>
                <div className="text-center space-y-2">
                  <div className="text-2xl font-bold">{(fusionResults.confidence * 100).toFixed(1)}%</div>
                  <p className="text-sm text-muted-foreground">AI Confidence</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Top Risk Drivers */}
          <Card>
            <CardHeader>
              <CardTitle>Key Behavioral Patterns</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {fusionResults.topRiskDrivers?.map((driver: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <h4 className="font-medium">
                        {driver.behavior.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        Confidence: {(driver.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold">{(driver.score * 100).toFixed(1)}%</div>
                      <div className="text-xs text-muted-foreground">Risk Score</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Model Explanations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                AI Model Explanation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Analysis Method</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Ensemble multimodal fusion</li>
                    <li>• Late fusion with attention mechanisms</li>
                    <li>• SHAP-based feature explanations</li>
                    <li>• Calibrated probability outputs</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Quality Indicators</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Video Quality: Good</li>
                    <li>• Audio Quality: Good</li>
                    <li>• Motion Artifacts: Minimal</li>
                    <li>• Lighting: Adequate</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Important Disclaimer */}
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-medium text-orange-800">Important Disclaimer</h4>
                  <p className="text-sm text-orange-700">
                    This AI screening analysis is for research purposes only and is not a substitute for 
                    professional medical diagnosis. Results should be interpreted by qualified healthcare 
                    professionals in conjunction with comprehensive clinical evaluation.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default FusionResults;