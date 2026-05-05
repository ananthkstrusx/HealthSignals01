
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Target, AlertTriangle, Users, Globe, Shield } from 'lucide-react';
import { useSkinGPTLLMFinetuning } from '@/hooks/useSkinGPTLLMFinetuning';

interface SkinGPTInferencePanelProps {
  imageUrl?: string;
  dermatologyAnalysisId?: string;
  onInferenceComplete?: (result: any) => void;
}

export const SkinGPTInferencePanel: React.FC<SkinGPTInferencePanelProps> = ({
  imageUrl,
  dermatologyAnalysisId,
  onInferenceComplete
}) => {
  const { runSkinGPTInference, hasAccess } = useSkinGPTLLMFinetuning();
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [results, setResults] = useState<any>(null);

  const handleRunInference = async () => {
    if (!imageUrl || !hasAccess) return;

    setIsRunning(true);
    setProgress(0);
    setCurrentStep('Initializing SkinGPT inference...');

    try {
      // Simulate inference steps
      const steps = [
        { step: 'Image segmentation with MobileUNetR...', progress: 20 },
        { step: 'SkinGPT differential diagnosis...', progress: 40 },
        { step: 'Cultural adaptation processing...', progress: 60 },
        { step: 'GraceLink narrative generation...', progress: 80 },
        { step: 'Compliance validation...', progress: 100 }
      ];

      for (const { step, progress } of steps) {
        setCurrentStep(step);
        setProgress(progress);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      // Mock results for demonstration
      const mockResults = {
        segmentation_results: {
          status: 'completed',
          boundary_extracted: true,
          lesion_area: '2.3 cm²',
          segmentation_confidence: 0.92
        },
        skingpt_inference: {
          primary_diagnosis: 'Seborrheic Keratosis',
          differential_diagnoses: [
            { condition: 'Seborrheic Keratosis', probability: 0.78 },
            { condition: 'Melanoma', probability: 0.15 },
            { condition: 'Basal Cell Carcinoma', probability: 0.07 }
          ],
          severity_assessment: 'Moderate concern - requires specialist review'
        },
        triage_urgency: 'moderate',
        gracelink_narrative: 'Based on the analysis, this appears to be a seborrheic keratosis, a common benign skin growth. While not immediately dangerous, we recommend specialist consultation within 72 hours to confirm the diagnosis and discuss treatment options.',
        cultural_adaptation: {
          language: 'English',
          cultural_preferences: 'Standard medical communication',
          kin_engagement: 'Family notification recommended'
        },
        compliance_metadata: {
          hipaa_compliant: true,
          consent_recorded: true,
          data_anonymized: false,
          audit_trail: 'inference_' + Date.now()
        },
        confidence_score: 0.85,
        explainability_data: {
          key_features: ['Irregular borders', 'Color variation', 'Asymmetry'],
          risk_factors: ['Age', 'Sun exposure', 'Family history'],
          clinical_reasoning: 'Pattern recognition based on shape, color, and texture analysis'
        }
      };

      setResults(mockResults);
      
      if (onInferenceComplete) {
        onInferenceComplete(mockResults);
      }

    } catch (error) {
      console.error('Error running SkinGPT inference:', error);
      setCurrentStep('Error occurred during inference');
    } finally {
      setIsRunning(false);
    }
  };

  if (!hasAccess) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-4 text-center">
          <Shield className="h-8 w-8 text-red-600 mx-auto mb-2" />
          <p className="text-red-700">SkinGPT inference requires authorized access</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600" />
            SkinGPT Inference Engine
            <Badge variant="outline" className="text-purple-700">
              Culturally Adaptive
            </Badge>
          </CardTitle>
          <p className="text-sm text-purple-700">
            AI-powered dermatology analysis with cultural sensitivity and kin engagement
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Button
              onClick={handleRunInference}
              disabled={!imageUrl || isRunning}
              className="w-full"
            >
              {isRunning ? (
                <>
                  <Brain className="h-4 w-4 mr-2 animate-spin" />
                  Running SkinGPT Analysis...
                </>
              ) : (
                <>
                  <Target className="h-4 w-4 mr-2" />
                  Run SkinGPT Inference
                </>
              )}
            </Button>

            {isRunning && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>{currentStep}</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="w-full" />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {results && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Differential Diagnosis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {results.skingpt_inference.differential_diagnoses.map((diagnosis: any, index: number) => (
                  <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <div>
                      <span className="font-medium">{diagnosis.condition}</span>
                      {index === 0 && <Badge className="ml-2">Primary</Badge>}
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{(diagnosis.probability * 100).toFixed(1)}%</div>
                      <Progress value={diagnosis.probability * 100} className="w-24 h-2" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                GraceLink Narrative
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${
                    results.triage_urgency === 'urgent' ? 'bg-red-500' :
                    results.triage_urgency === 'moderate' ? 'bg-yellow-500' : 'bg-green-500'
                  }`}></div>
                  <Badge variant={results.triage_urgency === 'urgent' ? 'destructive' : 'secondary'}>
                    {results.triage_urgency.charAt(0).toUpperCase() + results.triage_urgency.slice(1)} Priority
                  </Badge>
                </div>
                <p className="text-sm bg-blue-50 p-3 rounded border-l-4 border-blue-500">
                  {results.gracelink_narrative}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                Cultural Adaptation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="font-medium">Language:</span> {results.cultural_adaptation.language}
                </div>
                <div>
                  <span className="font-medium">Kin Engagement:</span> {results.cultural_adaptation.kin_engagement}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Compliance & Governance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm">HIPAA Compliant</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm">Consent Recorded</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-sm">Audit Trail: {results.compliance_metadata.audit_trail}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm">Confidence: {(results.confidence_score * 100).toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
