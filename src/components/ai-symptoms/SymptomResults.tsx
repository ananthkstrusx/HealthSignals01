
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle, Info, ArrowLeft, Brain, Sparkles } from 'lucide-react';
import type { PyTorchMedalpacaAnalysisResult } from '@/services/ai-symptoms/types';

interface SymptomResultsProps {
  results: PyTorchMedalpacaAnalysisResult;
  onReset: () => void;
}

const SymptomResults: React.FC<SymptomResultsProps> = ({ results, onReset }) => {
  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'emergency': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  const getUrgencyIcon = (urgency: string) => {
    switch (urgency) {
      case 'emergency':
      case 'high':
        return <AlertTriangle className="h-4 w-4" />;
      case 'medium':
        return <Info className="h-4 w-4" />;
      case 'low':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header with Proprietary Branding */}
      <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-blue-600" />
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Proprietary Analysis Results
            </span>
            <Sparkles className="h-5 w-5 text-purple-500" />
          </CardTitle>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>PyTorch Enhanced</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>MedAlpaca Powered</span>
            </div>
            {results.proprietary_features && Object.values(results.proprietary_features).some(enabled => enabled) && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span>Enhanced Features Active</span>
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Primary Analysis Results */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Analysis Results
            <Badge variant={getUrgencyColor(results.urgency_level)} className="flex items-center gap-1">
              {getUrgencyIcon(results.urgency_level)}
              {results.urgency_level} urgency
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-lg">{results.condition_name}</h3>
            <p className="text-sm text-muted-foreground">
              Confidence: {results.confidence_score}% | Severity: {results.severity_score}/10
            </p>
          </div>

          {results.icd_codes && results.icd_codes.length > 0 && (
            <div>
              <h4 className="font-medium mb-2">ICD Codes</h4>
              <div className="flex flex-wrap gap-2">
                {results.icd_codes.map((code, index) => (
                  <Badge key={index} variant="outline">{code}</Badge>
                ))}
              </div>
            </div>
          )}

          {results.medalpaca_reasoning && (
            <div>
              <h4 className="font-medium mb-2">AI Reasoning</h4>
              <p className="text-sm text-muted-foreground">{results.medalpaca_reasoning}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Differential Diagnoses */}
      {results.differential_diagnoses && results.differential_diagnoses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Differential Diagnoses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {results.differential_diagnoses.map((diagnosis, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <h4 className="font-medium">{diagnosis.condition}</h4>
                    {diagnosis.icd_code && (
                      <Badge variant="outline" className="mt-1">{diagnosis.icd_code}</Badge>
                    )}
                  </div>
                  <Badge variant="secondary">{diagnosis.probability}%</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Proprietary Features Results */}
      {results.proprietary_features && (
        <Card>
          <CardHeader>
            <CardTitle>Enhanced Analysis Features</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {results.scientific_wellbeing_score && (
              <div>
                <h4 className="font-medium">Scientific Wellbeing Score™</h4>
                <div className="text-2xl font-bold text-blue-600">{results.scientific_wellbeing_score}/100</div>
              </div>
            )}

            {results.temporal_patterns && (
              <div>
                <h4 className="font-medium">Temporal Pattern Analysis</h4>
                <p className="text-sm text-muted-foreground">
                  {results.temporal_patterns.pattern_insights?.length > 0 
                    ? results.temporal_patterns.pattern_insights.join(', ')
                    : 'No significant temporal patterns detected'}
                </p>
              </div>
            )}

            {results.causal_reasoning && (
              <div>
                <h4 className="font-medium">Causal Analysis</h4>
                <p className="text-sm text-muted-foreground">
                  Rare disease probability: {(results.causal_reasoning.rare_disease_probability * 100).toFixed(1)}%
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Self Care */}
        {results.self_care_guidance && results.self_care_guidance.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Self-Care Guidance</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {results.self_care_guidance.map((guidance, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{guidance}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* When to Seek Care */}
        {results.when_to_seek_care && results.when_to_seek_care.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>When to Seek Care</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {results.when_to_seek_care.map((care, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{care}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Emergency Indicators */}
      {results.emergency_indicators && results.emergency_indicators.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-700 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Emergency Indicators
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {results.emergency_indicators.map((indicator, index) => (
                <li key={index} className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-red-700">{indicator}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Reset Button */}
      <div className="flex justify-center">
        <Button onClick={onReset} variant="outline" className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          Analyze New Symptoms
        </Button>
      </div>
    </div>
  );
};

export default SymptomResults;
