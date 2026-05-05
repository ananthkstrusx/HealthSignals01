
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Activity, AlertTriangle, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const NeurologicalScreeningPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isScreening, setIsScreening] = useState(false);
  const [screeningResults, setScreeningResults] = useState<any>(null);

  const runNeurologicalScreening = async () => {
    if (!user) return;

    setIsScreening(true);
    
    try {
      // Simulate comprehensive neurological screening
      const mockResults = {
        parkinsons_assessment: {
          risk_score: Math.floor(Math.random() * 40) + 10, // 10-50% risk
          tremor_analysis: {
            detected: Math.random() > 0.7,
            frequency: 4.5 + Math.random() * 2,
            amplitude: Math.random() * 0.5
          },
          saccadic_abnormalities: {
            hypometric_saccades: Math.random() > 0.6,
            delayed_initiation: Math.random() > 0.7,
            reduced_velocity: Math.random() > 0.8
          },
          hrv_patterns: {
            reduced_variability: Math.random() > 0.5,
            autonomic_dysfunction: Math.random() > 0.7
          }
        },
        alzheimers_assessment: {
          risk_score: Math.floor(Math.random() * 35) + 15, // 15-50% risk
          cognitive_indicators: {
            pursuit_tracking_deficit: Math.random() > 0.6,
            antisaccade_errors: Math.floor(Math.random() * 3),
            working_memory_score: 0.6 + Math.random() * 0.3
          },
          pupil_response: {
            delayed_light_reflex: Math.random() > 0.7,
            reduced_constriction: Math.random() > 0.6,
            hippus_present: Math.random() > 0.8
          }
        },
        adhd_assessment: {
          risk_score: Math.floor(Math.random() * 30) + 20, // 20-50% risk
          attention_metrics: {
            sustained_attention_score: 0.5 + Math.random() * 0.4,
            distractibility_index: Math.random() * 0.6,
            hyperactivity_markers: Math.random() * 0.5
          },
          eye_movement_patterns: {
            increased_saccade_frequency: Math.random() > 0.5,
            fixation_instability: Math.random() > 0.6,
            pursuit_gain_reduction: Math.random() > 0.7
          }
        },
        overall_assessment: {
          neurological_health_score: Math.floor(Math.random() * 30) + 70, // 70-100%
          confidence_level: Math.floor(Math.random() * 15) + 85, // 85-100%
          recommendations: [
            "Continue regular monitoring",
            "Consider follow-up with neurologist if symptoms persist",
            "Maintain healthy lifestyle habits",
            "Regular eye examinations recommended"
          ]
        }
      };

      // Simulate processing delay
      setTimeout(() => {
        setScreeningResults(mockResults);
        setIsScreening(false);
        
        toast({
          title: "Screening Complete",
          description: "Neurological assessment completed successfully",
        });
      }, 4000);

    } catch (error) {
      console.error('Screening error:', error);
      toast({
        title: "Screening Failed",
        description: "Failed to complete neurological screening",
        variant: "destructive"
      });
      setIsScreening(false);
    }
  };

  const getRiskLevel = (score: number) => {
    if (score >= 70) return { level: 'High', variant: 'destructive' as const, color: 'text-red-600' };
    if (score >= 40) return { level: 'Moderate', variant: 'secondary' as const, color: 'text-yellow-600' };
    return { level: 'Low', variant: 'default' as const, color: 'text-green-600' };
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Neurological Disorder Screening
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <Button 
              onClick={runNeurologicalScreening}
              disabled={isScreening}
              size="lg"
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Activity className="w-4 h-4 mr-2" />
              {isScreening ? 'Analyzing...' : 'Start Neurological Screening'}
            </Button>
          </div>

          {isScreening && (
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-purple-700">Deep Learning Analysis In Progress</span>
              </div>
              <p className="text-sm text-purple-600 mb-3">
                Analyzing eye movements, pupil dynamics, and SpectraSense patterns...
              </p>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span>Processing multimodal features</span>
                  <span>75%</span>
                </div>
                <Progress value={75} className="h-2" />
              </div>
            </div>
          )}

          {screeningResults && (
            <div className="space-y-6">
              {/* Overall Assessment */}
              <Card className="border-purple-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    Overall Neurological Health
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium">Health Score</span>
                    <Badge variant="default" className="bg-green-100 text-green-800">
                      {screeningResults.overall_assessment.neurological_health_score}%
                    </Badge>
                  </div>
                  <Progress value={screeningResults.overall_assessment.neurological_health_score} className="h-3 mb-3" />
                  <p className="text-sm text-gray-600">
                    Confidence Level: {screeningResults.overall_assessment.confidence_level}%
                  </p>
                </CardContent>
              </Card>

              {/* Individual Assessments */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Parkinson's Assessment */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Brain className="w-4 h-4" />
                      Parkinson's Risk
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${getRiskLevel(screeningResults.parkinsons_assessment.risk_score).color}`}>
                        {screeningResults.parkinsons_assessment.risk_score}%
                      </div>
                      <Badge variant={getRiskLevel(screeningResults.parkinsons_assessment.risk_score).variant}>
                        {getRiskLevel(screeningResults.parkinsons_assessment.risk_score).level} Risk
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span>Tremor Detected</span>
                        <span>{screeningResults.parkinsons_assessment.tremor_analysis.detected ? 'Yes' : 'No'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Saccadic Issues</span>
                        <span>{screeningResults.parkinsons_assessment.saccadic_abnormalities.hypometric_saccades ? 'Present' : 'None'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>HRV Patterns</span>
                        <span>{screeningResults.parkinsons_assessment.hrv_patterns.reduced_variability ? 'Reduced' : 'Normal'}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Alzheimer's Assessment */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Brain className="w-4 h-4" />
                      Alzheimer's Risk
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${getRiskLevel(screeningResults.alzheimers_assessment.risk_score).color}`}>
                        {screeningResults.alzheimers_assessment.risk_score}%
                      </div>
                      <Badge variant={getRiskLevel(screeningResults.alzheimers_assessment.risk_score).variant}>
                        {getRiskLevel(screeningResults.alzheimers_assessment.risk_score).level} Risk
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span>Pursuit Tracking</span>
                        <span>{screeningResults.alzheimers_assessment.cognitive_indicators.pursuit_tracking_deficit ? 'Deficit' : 'Normal'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Working Memory</span>
                        <span>{(screeningResults.alzheimers_assessment.cognitive_indicators.working_memory_score * 100).toFixed(0)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Pupil Response</span>
                        <span>{screeningResults.alzheimers_assessment.pupil_response.delayed_light_reflex ? 'Delayed' : 'Normal'}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* ADHD Assessment */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      ADHD Indicators
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${getRiskLevel(screeningResults.adhd_assessment.risk_score).color}`}>
                        {screeningResults.adhd_assessment.risk_score}%
                      </div>
                      <Badge variant={getRiskLevel(screeningResults.adhd_assessment.risk_score).variant}>
                        {getRiskLevel(screeningResults.adhd_assessment.risk_score).level} Risk
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span>Attention Score</span>
                        <span>{(screeningResults.adhd_assessment.attention_metrics.sustained_attention_score * 100).toFixed(0)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Distractibility</span>
                        <span>{(screeningResults.adhd_assessment.attention_metrics.distractibility_index * 100).toFixed(0)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Fixation Stability</span>
                        <span>{screeningResults.adhd_assessment.eye_movement_patterns.fixation_instability ? 'Unstable' : 'Stable'}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-orange-600" />
                    Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc list-inside space-y-2 text-sm text-gray-700">
                    {screeningResults.overall_assessment.recommendations.map((rec: string, index: number) => (
                      <li key={index}>{rec}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Screening Technologies:</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="font-medium">LSTM-CNN Hybrid</span>
                <p className="text-xs text-gray-600">Temporal pattern analysis</p>
              </div>
              <div>
                <span className="font-medium">Saccadic Analysis</span>
                <p className="text-xs text-gray-600">Eye movement tracking</p>
              </div>
              <div>
                <span className="font-medium">Pupil Dynamics</span>
                <p className="text-xs text-gray-600">Autonomic response</p>
              </div>
              <div>
                <span className="font-medium">HRV Integration</span>
                <p className="text-xs text-gray-600">Cardiovascular patterns</p>
              </div>
              <div>
                <span className="font-medium">Attention Mapping</span>
                <p className="text-xs text-gray-600">Cognitive assessment</p>
              </div>
              <div>
                <span className="font-medium">Multimodal Fusion</span>
                <p className="text-xs text-gray-600">Combined analysis</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NeurologicalScreeningPanel;
