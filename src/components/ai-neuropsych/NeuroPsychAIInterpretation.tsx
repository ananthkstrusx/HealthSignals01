
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, AlertTriangle, CheckCircle, Clock, TrendingUp, Cpu, Zap } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useVitalFusionCognitiveData } from '@/hooks/useVitalFusionCognitiveData';

interface AIInterpretationProps {
  assessmentData: any;
  indices: {
    cli: number;
    esi: number;
    ssi: number;
    fmi: number;
    nprs: number;
  };
}

interface PyTorchPrediction {
  disease: string;
  probability: number;
  confidence: number;
  risk_factors: string[];
  biomarker_contributions: {
    eeg_contribution: number;
    hrv_contribution: number;
    speech_contribution: number;
    facial_contribution: number;
  };
}

interface PyTorchModelResponse {
  meta: {
    model_type: string;
    model_version: string;
    inference_time: number;
    feature_dimensions: {
      eeg: number;
      hrv: number;
      speech: number;
      facial: number;
    };
  };
  predictions: PyTorchPrediction[];
  feature_importance: {
    eeg_importance: number;
    hrv_importance: number;
    speech_importance: number;
    facial_importance: number;
    top_features: Array<{
      name: string;
      importance: number;
    }>;
  };
  recommendations: string[];
  confidence_metrics: {
    overall_confidence: number;
    prediction_certainty: number;
    model_agreement: string;
    uncertainty_quantification: number;
  };
}

const NeuroPsychAIInterpretation: React.FC<AIInterpretationProps> = ({ assessmentData, indices }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { cognitiveData } = useVitalFusionCognitiveData(user?.id);
  const [loading, setLoading] = useState(false);
  const [modelResponse, setModelResponse] = useState<PyTorchModelResponse | null>(null);
  const [realTimeMode, setRealTimeMode] = useState(false);

  const runPyTorchAnalysis = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Prepare enhanced features for PyTorch model with VitalFusion integration
      const features = {
        eegFeatures: {
          bandpower: [
            ...(assessmentData.eeg_theta_electrodes || [0, 0, 0, 0]),
            ...(assessmentData.eeg_alpha_electrodes || [0, 0, 0, 0]),
            ...(assessmentData.eeg_beta_electrodes || [0, 0, 0, 0])
          ],
          cli: indices.cli
        },
        hrvFeatures: {
          lf_hf_ratio: assessmentData.ecg_lf_power / (assessmentData.ecg_hf_power || 1),
          sdnn: assessmentData.ecg_sdnn,
          // Integrate VitalFusion HRV data if available
          vitalfusion_hrv: cognitiveData?.vitals.hrv || null
        },
        speechSentiment: {
          sentimentScore: -(assessmentData.speech_negative_words / (assessmentData.speech_total_words || 1)),
          speechRate: assessmentData.speech_rate
        },
        microExpressions: {
          deltaFau: assessmentData.facial_delta_fau || [0, 0, 0],
          baselineFau: assessmentData.facial_baseline_fau || [0, 0, 0]
        },
        // NEW: VitalFusion facial & cognitive analytics
        vitalfusionCognitive: cognitiveData ? {
          attention: cognitiveData.cognitive.attention,
          fatigue: cognitiveData.cognitive.fatigue,
          mood: cognitiveData.cognitive.mood,
          alertness: cognitiveData.cognitive.alertness,
          cognitiveHealthIndex: cognitiveData.compositeIndices.cognitiveHealthIndex,
          stressRecoveryScore: cognitiveData.compositeIndices.stressRecoveryScore,
          confidence: cognitiveData.confidence
        } : null
      };

      const patientMeta = {
        userId: user.id,
        assessmentId: assessmentData.id,
        timestamp: assessmentData.assessment_date || new Date().toISOString(),
        realTimeMode: realTimeMode,
        hasVitalFusionData: cognitiveData !== null
      };

      console.log('Calling PyTorch ML model with features:', features);

      // Call PyTorch model edge function
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: { features, patient_meta: patientMeta }
      });

      if (error) throw error;

      setModelResponse(data);

      // Store ML results in database
      const { error: storeError } = await supabase
        .from('ai_neuropsychiatry_summaries')
        .insert({
          patient_id: user.id,
          age: 30, // This should come from user profile
          gender: 'unknown', // This should come from user profile
          cli: indices.cli,
          esi: indices.esi,
          ssi: indices.ssi,
          fmi: indices.fmi,
          nprs: indices.nprs,
          diagnosis: data.predictions.filter((p: PyTorchPrediction) => p.probability > 0.7).map((p: PyTorchPrediction) => p.disease).join(', '),
          recommended_therapy: data.recommendations
        });

      if (storeError) {
        console.error('Error storing ML results:', storeError);
      }

      toast({
        title: "PyTorch Analysis Complete",
        description: cognitiveData 
          ? `Analysis with VitalFusion facial analytics integration completed` 
          : `Model inference completed`,
      });

    } catch (error) {
      console.error('PyTorch ML analysis error:', error);
      toast({
        title: "Analysis Error",
        description: "Failed to run PyTorch model. Please check model server.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (probability: number) => {
    if (probability >= 0.8) return 'text-red-600 bg-red-50 border-red-200';
    if (probability >= 0.6) return 'text-orange-600 bg-orange-50 border-orange-200';
    if (probability >= 0.4) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-green-600 bg-green-50 border-green-200';
  };

  const getSeverityIcon = (probability: number) => {
    if (probability >= 0.8) return <AlertTriangle className="h-4 w-4" />;
    if (probability >= 0.6) return <Clock className="h-4 w-4" />;
    return <CheckCircle className="h-4 w-4" />;
  };

  const getRiskLevel = (probability: number) => {
    if (probability >= 0.8) return 'High Risk';
    if (probability >= 0.6) return 'Moderate Risk';
    if (probability >= 0.4) return 'Low Risk';
    return 'Minimal Risk';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-6 w-6 text-purple-600" />
          PyTorch Neuropsychiatric ML Analysis
          <Badge variant="outline" className="bg-purple-50 text-purple-700">
            <Cpu className="h-3 w-3 mr-1" />
            Deep Learning
          </Badge>
          {realTimeMode && (
            <Badge variant="outline" className="bg-green-50 text-green-700">
              <Zap className="h-3 w-3 mr-1" />
              Real-time
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Advanced PyTorch neural network analysis for neuropsychiatric condition prediction with uncertainty quantification.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {cognitiveData && (
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-4 w-4 text-purple-600" />
              <span className="font-semibold text-purple-900">Forecura Vytalynx Integration Active</span>
            </div>
            <p className="text-sm text-purple-700">
              Facial analytics from Forecura Vytalynx will enhance neuropsychiatric interpretations with attention, 
              fatigue, mood, and cognitive health markers.
            </p>
          </div>
        )}

        {!modelResponse ? (
          <div className="text-center py-8">
            <Brain className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-semibold mb-2">Run PyTorch ML Analysis</h3>
            <p className="text-gray-600 mb-4">
              Deploy state-of-the-art deep learning models for neuropsychiatric disease prediction and risk assessment.
            </p>
            <div className="flex items-center justify-center gap-4 mb-4">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={realTimeMode}
                  onChange={(e) => setRealTimeMode(e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm">Real-time inference</span>
              </label>
            </div>
            <Button onClick={runPyTorchAnalysis} disabled={loading} className="bg-purple-600 hover:bg-purple-700">
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Running PyTorch Model...
                </>
              ) : (
                <>
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Run PyTorch Analysis
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Model Metadata */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h4 className="font-semibold text-blue-900 mb-2">Model Information</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <div className="font-medium">Model Type</div>
                  <div className="text-blue-800">{modelResponse.meta.model_type}</div>
                </div>
                <div>
                  <div className="font-medium">Version</div>
                  <div className="text-blue-800">{modelResponse.meta.model_version}</div>
                </div>
                <div>
                  <div className="font-medium">Confidence</div>
                  <div className="text-blue-800">{(modelResponse.confidence_metrics.overall_confidence * 100).toFixed(1)}%</div>
                </div>
                <div>
                  <div className="font-medium">Features</div>
                  <div className="text-blue-800">{Object.values(modelResponse.meta.feature_dimensions).reduce((a, b) => a + b, 0)}</div>
                </div>
              </div>
            </div>

            {/* Disease Predictions */}
            <div>
              <h4 className="font-semibold mb-4">Disease Risk Predictions</h4>
              <div className="space-y-4">
                {modelResponse.predictions.map((prediction, index) => (
                  <Card key={index} className={`border-l-4 ${getSeverityColor(prediction.probability)}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          {getSeverityIcon(prediction.probability)}
                          <h5 className="font-semibold">{prediction.disease}</h5>
                          <Badge className={getSeverityColor(prediction.probability)} variant="secondary">
                            {getRiskLevel(prediction.probability)}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-600">Probability</div>
                          <div className="font-semibold">{(prediction.probability * 100).toFixed(1)}%</div>
                        </div>
                      </div>
                      
                      <Progress value={prediction.probability * 100} className="mb-3" />
                      
                      <div className="text-sm text-gray-600 mb-3">
                        Model Confidence: {(prediction.confidence * 100).toFixed(1)}%
                      </div>
                      
                      {prediction.risk_factors.length > 0 && (
                        <div className="mb-3">
                          <div className="text-sm font-medium mb-2">Contributing Risk Factors:</div>
                          <ul className="text-sm space-y-1">
                            {prediction.risk_factors.map((factor, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <AlertTriangle className="h-3 w-3 text-orange-500 mt-0.5 flex-shrink-0" />
                                {factor}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Biomarker Contributions */}
                      <div>
                        <div className="text-sm font-medium mb-2">Biomarker Contributions:</div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="flex justify-between">
                            <span>EEG:</span>
                            <span>{(prediction.biomarker_contributions.eeg_contribution * 100).toFixed(0)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>HRV:</span>
                            <span>{(prediction.biomarker_contributions.hrv_contribution * 100).toFixed(0)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Speech:</span>
                            <span>{(prediction.biomarker_contributions.speech_contribution * 100).toFixed(0)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Facial:</span>
                            <span>{(prediction.biomarker_contributions.facial_contribution * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Feature Importance */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-3">Feature Importance Analysis</h4>
              <div className="space-y-2">
                {modelResponse.feature_importance.top_features.map((feature, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="w-32 text-sm font-medium">{feature.name}</div>
                    <div className="flex-1">
                      <Progress value={feature.importance * 100} className="h-2" />
                    </div>
                    <div className="text-sm font-medium">{(feature.importance * 100).toFixed(0)}%</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Clinical Recommendations */}
            {modelResponse.recommendations.length > 0 && (
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <h4 className="font-semibold text-green-900 mb-3">Clinical Recommendations</h4>
                <ul className="space-y-2">
                  {modelResponse.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start gap-2 text-green-800">
                      <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Model Uncertainty */}
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
              <h4 className="font-semibold text-yellow-900 mb-2">Model Uncertainty & Reliability</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-medium">Prediction Certainty</div>
                  <div className="text-yellow-800">{(modelResponse.confidence_metrics.prediction_certainty * 100).toFixed(1)}%</div>
                </div>
                <div>
                  <div className="font-medium">Model Agreement</div>
                  <div className="text-yellow-800 capitalize">{modelResponse.confidence_metrics.model_agreement}</div>
                </div>
              </div>
              <div className="mt-2 text-xs text-yellow-700">
                Uncertainty: {(modelResponse.confidence_metrics.uncertainty_quantification * 100).toFixed(1)}% - 
                Lower uncertainty indicates higher model confidence in predictions.
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default NeuroPsychAIInterpretation;
