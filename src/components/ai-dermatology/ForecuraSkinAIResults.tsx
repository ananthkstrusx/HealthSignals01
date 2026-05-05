import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  TrendingUp,
  Brain,
  Eye,
  FileText,
  Activity
} from 'lucide-react';

interface ForecuraSkinAIResultsProps {
  analysis: any;
}

export function ForecuraSkinAIResults({ analysis }: ForecuraSkinAIResultsProps) {
  const [activeTab, setActiveTab] = useState('overview');
  
  const diagnoses = analysis.ai_diagnoses || {};
  
  // Support both camelCase (new on-device) and snake_case (legacy) formats
  const primaryDiagnosis = diagnoses.primaryDiagnosis?.condition || 
    diagnoses.primary_diagnosis || 
    analysis.skin_condition || 
    'Unknown';
  const confidence = analysis.confidence_score 
    ? (analysis.confidence_score > 1 ? analysis.confidence_score : analysis.confidence_score * 100) 
    : 0;
  const differentialDx = diagnoses.differentialDiagnoses || diagnoses.differential_diagnoses || [];
  const clinicalReasoning = diagnoses.clinicalNotes || diagnoses.clinical_reasoning || '';
  const explainability = diagnoses.explainability || {};
  const fairnessMetrics = diagnoses.fairness_metrics || {};
  const recommendations = diagnoses.recommendations || [];
  const followUpActions = diagnoses.followUpActions || [];
  const requiresProfessionalReview = diagnoses.requiresProfessionalReview;
  const urgencyLevel = diagnoses.primaryDiagnosis?.urgency || diagnoses.urgency_level || 'routine';
  const processingMetadata = diagnoses.processingMetadata || {};
  
  const getUrgencyColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'emergency': return 'bg-red-100 text-red-800 border-red-300';
      case 'urgent': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'semi-urgent': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default: return 'bg-green-100 text-green-800 border-green-300';
    }
  };
  
  const getConfidenceColor = (score: number) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-orange-600';
  };

  return (
    <div className="space-y-6">
      {/* Header with Primary Diagnosis */}
      <Card className="border-2 border-primary/20">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl mb-2">Forecura Skin AI Analysis</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-sm">
                  Model: {analysis.ai_model || 'SkinGPT'}
                </Badge>
                <Badge variant="outline" className="text-sm">
                  Analysis Date: {new Date(analysis.created_at).toLocaleDateString()}
                </Badge>
              </div>
            </div>
            <Badge className={getUrgencyColor(urgencyLevel)}>
              {urgencyLevel?.toUpperCase() || 'ROUTINE'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Image */}
            <div>
              <h3 className="font-semibold mb-2">Analyzed Image</h3>
              <div className="relative rounded-lg overflow-hidden border">
                <img 
                  src={analysis.image_url} 
                  alt="Skin analysis" 
                  className="w-full h-auto"
                />
                {explainability.grad_cam_url && (
                  <div className="absolute top-2 right-2">
                    <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                      <Eye className="w-3 h-3 mr-1" />
                      Grad-CAM Available
                    </Badge>
                  </div>
                )}
              </div>
            </div>
            
            {/* Primary Diagnosis */}
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-primary" />
                  Primary Diagnosis
                </h3>
                <div className="text-2xl font-bold text-primary mb-2">{primaryDiagnosis}</div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Confidence:</span>
                  <span className={`font-semibold ${getConfidenceColor(confidence)}`}>
                    {confidence.toFixed(1)}%
                  </span>
                </div>
                <Progress value={confidence} className="h-2 mt-2" />
              </div>
              
              {analysis.body_location && (
                <div>
                  <span className="text-sm text-muted-foreground">Body Location:</span>
                  <p className="font-medium capitalize">{analysis.body_location}</p>
                </div>
              )}
              
              {fairnessMetrics.fitzpatrick_type && (
                <div>
                  <span className="text-sm text-muted-foreground">Fitzpatrick Type:</span>
                  <p className="font-medium">Type {fairnessMetrics.fitzpatrick_type}</p>
                  <Badge variant="outline" className="mt-1 text-xs">
                    Bias-Corrected Analysis
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Analysis Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="differential" className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Differential Dx
          </TabsTrigger>
          <TabsTrigger value="explainability" className="flex items-center gap-2">
            <Brain className="w-4 h-4" />
            Explainability
          </TabsTrigger>
          <TabsTrigger value="recommendations" className="flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Recommendations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Clinical Reasoning
              </CardTitle>
            </CardHeader>
            <CardContent>
              {clinicalReasoning ? (
                <div className="prose prose-sm max-w-none">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{clinicalReasoning}</p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  Clinical reasoning will be generated based on the analysis findings.
                </p>
              )}
              
              {processingMetadata.onDevice && (
                <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground">
                    ✓ Analyzed on-device in {processingMetadata.processingTimeMs?.toFixed(0)}ms • 
                    Privacy-first: No cloud processing
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {requiresProfessionalReview && (
            <Alert className="bg-orange-50 border-orange-200">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800 text-sm">
                <strong>Professional Review Recommended:</strong> Based on this analysis, we recommend scheduling 
                an appointment with a dermatologist for further evaluation.
              </AlertDescription>
            </Alert>
          )}

          {fairnessMetrics.bias_correction_applied && (
            <Alert className="bg-blue-50 border-blue-200">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800 text-sm">
                <strong>Fairness Audit:</strong> This analysis has been bias-corrected for Fitzpatrick Type {fairnessMetrics.fitzpatrick_type}.
                Confidence calibrated across {fairnessMetrics.training_diversity || 'diverse'} training cohorts.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        <TabsContent value="differential" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Differential Diagnoses</CardTitle>
            </CardHeader>
            <CardContent>
              {differentialDx.length > 0 ? (
                <div className="space-y-3">
                  {differentialDx.map((dx: any, index: number) => (
                    <div key={index} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">{index + 1}. {dx.condition || dx.name}</h4>
                        <Badge variant="outline">
                          {dx.probability || dx.confidence}%
                        </Badge>
                      </div>
                      <Progress value={dx.probability || dx.confidence} className="h-2" />
                      {dx.reasoning && (
                        <p className="text-sm text-muted-foreground">{dx.reasoning}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No differential diagnoses available for this analysis.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="explainability" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5" />
                Explainable AI Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {explainability.grad_cam_url && (
                <div>
                  <h4 className="font-semibold mb-2">Grad-CAM Visualization</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Heat map highlighting regions that influenced the AI's diagnosis
                  </p>
                  <img 
                    src={explainability.grad_cam_url} 
                    alt="Grad-CAM visualization" 
                    className="w-full rounded-lg border"
                  />
                </div>
              )}
              
              {explainability.key_features && (
                <div>
                  <h4 className="font-semibold mb-2">Key Visual Features</h4>
                  <ul className="space-y-2">
                    {explainability.key_features.map((feature: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              {explainability.shap_values && (
                <div>
                  <h4 className="font-semibold mb-2">SHAP Feature Attribution</h4>
                  <p className="text-sm text-muted-foreground">
                    Quantitative pixel-level contribution to the diagnosis decision
                  </p>
                  <div className="mt-2 text-xs font-mono bg-muted p-3 rounded">
                    {JSON.stringify(explainability.shap_values, null, 2)}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Clinical Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recommendations.length > 0 ? (
                <ul className="space-y-3">
                  {recommendations.map((rec: any, index: number) => (
                    <li key={index} className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                      <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        {typeof rec === 'string' ? (
                          <p className="text-sm">{rec}</p>
                        ) : (
                          <>
                            <h5 className="font-semibold text-sm mb-1">{rec.title || rec.action || rec.condition}</h5>
                            {rec.description && (
                              <p className="text-sm text-muted-foreground">{rec.description}</p>
                            )}
                            {rec.priority && (
                              <Badge variant="outline" className="mt-2 text-xs">
                                Priority: {rec.priority}
                              </Badge>
                            )}
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No specific recommendations generated for this analysis.
                </p>
              )}
            </CardContent>
          </Card>

          {followUpActions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Follow-up Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {followUpActions.map((action: string, index: number) => (
                    <li key={index} className="flex items-center gap-2 text-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                      {action}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Medical Disclaimer */}
          <Alert className="border-yellow-300 bg-yellow-50">
            <AlertTriangle className="h-4 w-4 text-yellow-700" />
            <AlertDescription className="text-yellow-800 text-sm">
              <strong>Important Medical Disclaimer:</strong> This AI analysis is for informational and screening purposes only. 
              It is not a substitute for professional medical diagnosis. Please consult a board-certified dermatologist for 
              definitive diagnosis and treatment planning, especially for concerning lesions or urgent conditions.
            </AlertDescription>
          </Alert>
        </TabsContent>
      </Tabs>
    </div>
  );
}
