
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ImagingAnalysis } from "@/services/aiImagingService";
import { format } from "date-fns";
import { AlertTriangle, CheckCircle, Info, Activity } from "lucide-react";

interface ResultsDisplayProps {
  analysis: ImagingAnalysis;
}

export function ResultsDisplay({ analysis }: ResultsDisplayProps) {
  console.log('ResultsDisplay: Rendering analysis:', analysis);
  
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return format(new Date(dateString), 'PPP p');
  };
  
  const getImageTypeLabel = (type: string) => {
    switch (type) {
      case 'x-ray': return 'X-Ray';
      case 'ct': return 'CT Scan';
      case 'mri': return 'MRI';
      case 'ultrasound': return 'Ultrasound';
      default: return type;
    }
  };

  const getPneumoniaRiskLevel = (probability?: number) => {
    if (!probability) return null;
    if (probability > 0.7) return { level: 'High Risk', color: 'destructive' as const };
    if (probability > 0.3) return { level: 'Moderate Risk', color: 'default' as const };
    return { level: 'Low Risk', color: 'secondary' as const };
  };

  const pneumoniaRisk = getPneumoniaRiskLevel(analysis.pneumonia_probability);
  
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Medical AI Analysis Results
            </CardTitle>
            <CardDescription>
              {analysis.ai_model} | {formatDate(analysis.created_at)}
            </CardDescription>
          </div>
          
          <div className="flex gap-2">
            <Badge variant={analysis.confidence_score && analysis.confidence_score > 85 ? "default" : "secondary"}>
              {analysis.confidence_score ? `${analysis.confidence_score.toFixed(1)}% confidence` : 'Processing'}
            </Badge>
            {pneumoniaRisk && (
              <Badge variant={pneumoniaRisk.color}>
                {pneumoniaRisk.level}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-1">
            <img 
              src={analysis.image_url} 
              alt={`${analysis.image_type} of ${analysis.body_part}`}
              className="rounded-lg max-h-64 mx-auto object-contain border"
            />
          </div>
          
          <div className="flex-1 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Image Type</p>
                <p className="text-sm">{getImageTypeLabel(analysis.image_type)}</p>
              </div>
              
              <div>
                <p className="text-sm font-medium text-muted-foreground">Body Part</p>
                <p className="text-sm">{analysis.body_part}</p>
              </div>
            </div>

            {/* Medical Interpretation - Main Findings */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                <Info className="h-4 w-4" />
                Medical Interpretation
              </h4>
              <p className="text-sm text-blue-800 whitespace-pre-wrap">
                {analysis.findings || 'Analysis in progress...'}
              </p>
            </div>

            {/* Pneumonia Detection Results for Chest X-rays */}
            {analysis.image_type === 'x-ray' && analysis.body_part.toLowerCase().includes('chest') && analysis.pneumonia_probability !== undefined && (
              <div className="space-y-2">
                <h4 className="font-medium">Pneumonia Detection</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Pneumonia: </span>
                    <span className="font-medium">{(analysis.pneumonia_probability * 100).toFixed(1)}%</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Normal: </span>
                    <span className="font-medium">{((analysis.normal_probability || 0) * 100).toFixed(1)}%</span>
                  </div>
                </div>
                
                {pneumoniaRisk && analysis.pneumonia_probability > 0.3 && (
                  <Alert variant={analysis.pneumonia_probability > 0.7 ? "destructive" : "default"}>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      {analysis.pneumonia_probability > 0.7 
                        ? "High probability of pneumonia detected. Immediate medical attention recommended."
                        : "Possible signs of pneumonia. Clinical correlation advised."
                      }
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}

            {/* Detected Conditions */}
            {analysis.detected_conditions && analysis.detected_conditions.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Detected Conditions</h4>
                <div className="flex flex-wrap gap-1">
                  {analysis.detected_conditions.map((condition, index) => (
                    <Badge key={index} variant="outline">{condition}</Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Additional Findings */}
            {analysis.additional_findings && analysis.additional_findings.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Additional Findings</h4>
                <ul className="text-sm space-y-1">
                  {analysis.additional_findings.map((finding, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Info className="h-3 w-3 mt-1 text-muted-foreground" />
                      {finding}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Clinical Recommendations */}
            {analysis.recommendations && analysis.recommendations.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-semibold text-green-900 mb-2 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  Clinical Recommendations
                </h4>
                <ul className="text-sm space-y-1">
                  {analysis.recommendations.map((recommendation, index) => (
                    <li key={index} className="flex items-start gap-2 text-green-800">
                      <CheckCircle className="h-3 w-3 mt-1 text-green-600" />
                      {recommendation}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Professional Medical Disclaimer */}
        <Alert className="bg-amber-50 border-amber-200">
          <Info className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800">
            <strong>For Medical Professionals:</strong> This AI analysis is provided as a diagnostic aid and should be interpreted within the clinical context. Final diagnosis and treatment decisions remain the responsibility of the attending physician.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
