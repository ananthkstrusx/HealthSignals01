
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { format } from "date-fns";
import { DermatologyAnalysis } from "@/services/aiDermatologyService";
import { AlertTriangle, CheckCircle, Info, Eye } from "lucide-react";
import { ForecuraSkinAIResults } from "./ForecuraSkinAIResults";

interface DermatologyResultsProps {
  analysis: DermatologyAnalysis;
}

export function DermatologyResults({ analysis }: DermatologyResultsProps) {
  // Check for new on-device analysis format OR legacy Forecura format
  const hasNewFormat = analysis.ai_diagnoses && 
    typeof analysis.ai_diagnoses === 'object' &&
    (analysis.ai_diagnoses.primaryDiagnosis || 
     analysis.ai_diagnoses.clinicalNotes ||
     analysis.ai_diagnoses.recommendations);

  const hasForecuraAnalysis = analysis.ai_diagnoses && 
    typeof analysis.ai_diagnoses === 'object' &&
    (analysis.ai_diagnoses.clinical_reasoning || 
     analysis.ai_diagnoses.explainability ||
     analysis.ai_diagnoses.fairness_metrics);

  // Use new format or Forecura format
  if (hasNewFormat || hasForecuraAnalysis) {
    return <ForecuraSkinAIResults analysis={analysis} />;
  }

  // Legacy display for backward compatibility
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return format(new Date(dateString), 'PPP p');
  };
  
  const getConfidenceColor = (score?: number) => {
    if (!score) return "secondary";
    if (score >= 80) return "default";
    if (score >= 60) return "secondary";
    return "destructive";
  };

  const getRiskLevel = () => {
    return analysis.ai_diagnoses?.riskAssessment || 'Unknown';
  };

  const getUrgencyLevel = () => {
    return analysis.ai_diagnoses?.urgency || 'Routine';
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-blue-500" />
              AI Dermatology Analysis Results
            </CardTitle>
            <CardDescription>
              {analysis.ai_model} | {formatDate(analysis.created_at)}
            </CardDescription>
          </div>
          
          <div className="flex gap-2">
            <Badge variant={getConfidenceColor(analysis.confidence_score)}>
              {analysis.confidence_score ? `${analysis.confidence_score}% confidence` : 'Processing'}
            </Badge>
            {getRiskLevel() === 'High' && (
              <Badge variant="destructive">
                High Risk
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Risk Assessment Alert */}
        {analysis.ai_diagnoses?.riskAssessment === 'High' && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>High Risk Assessment:</strong> This lesion requires immediate dermatologist evaluation.
            </AlertDescription>
          </Alert>
        )}

        {analysis.ai_diagnoses?.riskAssessment === 'Moderate' && (
          <Alert variant="default">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Moderate Risk:</strong> Recommend dermatologist consultation for proper evaluation.
            </AlertDescription>
          </Alert>
        )}
        
        <div className="flex flex-col md:flex-row gap-6">
          {/* Image Display */}
          <div className="flex-1">
            <img 
              src={analysis.image_url} 
              alt="Skin condition analysis"
              className="rounded-lg max-h-64 mx-auto object-contain border"
            />
          </div>
          
          {/* Analysis Results */}
          <div className="flex-1 space-y-4">
            <div>
              <h3 className="text-lg font-medium">Primary Diagnosis</h3>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Condition</p>
                  <p className="text-sm font-medium">
                    {analysis.skin_condition || "Analysis in progress..."}
                  </p>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Body Location</p>
                  <p className="text-sm capitalize">{analysis.body_location}</p>
                </div>
              </div>
            </div>

            {/* Risk and Urgency */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Risk Level</p>
                <Badge variant={getRiskLevel() === 'High' ? 'destructive' : getRiskLevel() === 'Moderate' ? 'default' : 'secondary'}>
                  {getRiskLevel()}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Urgency</p>
                <p className="text-sm">{getUrgencyLevel()}</p>
              </div>
            </div>
            
            {/* AI Diagnosis Details */}
            {analysis.ai_diagnoses && analysis.ai_diagnoses.primaryDiagnosis && (
              <div>
                <h3 className="text-lg font-medium">AI Assessment</h3>
                <div className="mt-2 space-y-3">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Primary Diagnosis</p>
                    <p className="text-sm">{analysis.ai_diagnoses.primaryDiagnosis}</p>
                  </div>
                  
                  {analysis.ai_diagnoses.differentialDiagnoses && analysis.ai_diagnoses.differentialDiagnoses.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Differential Diagnoses</p>
                      <ul className="mt-1 space-y-1">
                        {analysis.ai_diagnoses.differentialDiagnoses.map((diff: any, i: number) => (
                          <li key={i} className="text-sm flex justify-between">
                            <span>{diff.condition}</span>
                            <span className="text-muted-foreground">{diff.confidence}%</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  {analysis.ai_diagnoses.recommendedFollowUp && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Recommended Follow-up</p>
                      <p className="text-sm">{analysis.ai_diagnoses.recommendedFollowUp}</p>
                    </div>
                  )}

                  {analysis.ai_diagnoses.additionalNotes && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Additional Notes</p>
                      <p className="text-sm text-muted-foreground">{analysis.ai_diagnoses.additionalNotes}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Medical Disclaimer */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>Medical Disclaimer:</strong> This AI analysis is for informational purposes only and should not replace professional medical diagnosis. Always consult qualified dermatologists for medical decisions, especially for suspicious lesions.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
