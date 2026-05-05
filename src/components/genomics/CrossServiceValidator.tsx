import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertTriangle, XCircle, RefreshCw, Network } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface ValidationResult {
  service: string;
  status: 'validated' | 'warning' | 'conflict';
  message: string;
  confidence: number;
}

interface CrossValidationReport {
  patient_guid: string;
  primary_prediction: string;
  overall_confidence: number;
  validations: ValidationResult[];
  final_recommendation: string;
  timestamp: string;
}

export const CrossServiceValidator: React.FC = () => {
  const { toast } = useToast();
  const [isValidating, setIsValidating] = useState(false);
  const [validationReport, setValidationReport] = useState<CrossValidationReport | null>(null);

  const mockValidation = (): CrossValidationReport => {
    const validations: ValidationResult[] = [
      {
        service: 'AI Biomarkers',
        status: 'validated',
        message: 'HbA1c elevation (7.8%) supports T2D genetic risk prediction',
        confidence: 0.87
      },
      {
        service: 'AI ECG',
        status: 'warning',
        message: 'Subtle QT prolongation detected, may indicate cardiac risk',
        confidence: 0.72
      },
      {
        service: 'AI Neuropsych',
        status: 'validated',
        message: 'Speech patterns consistent with autism proneness score',
        confidence: 0.84
      },
      {
        service: 'AI Imaging',
        status: 'conflict',
        message: 'No hepatic steatosis detected despite high metabolic risk genes',
        confidence: 0.45
      },
      {
        service: 'AI Wellbeing',
        status: 'validated',
        message: 'Wellbeing score corrected from 82 to 61 based on risk factors',
        confidence: 0.91
      }
    ];

    return {
      patient_guid: 'fc-demo-4321',
      primary_prediction: 'High cardiometabolic risk with autism proneness',
      overall_confidence: 0.76,
      validations,
      final_recommendation: 'Enhanced monitoring for diabetes progression, cardiac screening, and neurodevelopmental assessment',
      timestamp: new Date().toISOString()
    };
  };

  const handleValidate = () => {
    setIsValidating(true);
    
    setTimeout(() => {
      const report = mockValidation();
      setValidationReport(report);
      setIsValidating(false);
      
      toast({
        title: "Cross-Service Validation Complete",
        description: `Overall confidence: ${(report.overall_confidence * 100).toFixed(0)}%`,
      });
    }, 2000);
  };

  const getStatusIcon = (status: ValidationResult['status']) => {
    switch (status) {
      case 'validated':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'conflict':
        return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getStatusBadge = (status: ValidationResult['status']) => {
    switch (status) {
      case 'validated':
        return <Badge variant="default" className="bg-green-100 text-green-800">Validated</Badge>;
      case 'warning':
        return <Badge variant="default" className="bg-yellow-100 text-yellow-800">Warning</Badge>;
      case 'conflict':
        return <Badge variant="destructive">Conflict</Badge>;
    }
  };

  const getOverallStatusColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Validation Trigger */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Network className="h-5 w-5" />
            Cross-Service Validation Engine
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center space-y-4">
            <p className="text-muted-foreground">
              Validate genomic predictions across all AI modules for comprehensive risk assessment
            </p>
            <Button 
              onClick={handleValidate} 
              disabled={isValidating}
              size="lg"
              className="w-full sm:w-auto"
            >
              {isValidating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Validating Across Services...
                </>
              ) : (
                <>
                  <Network className="h-4 w-4 mr-2" />
                  Run Cross-Service Validation
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Validation Results */}
      {validationReport && (
        <div className="space-y-6">
          {/* Overall Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Validation Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-sm text-blue-500">Patient GUID</div>
                  <div className="font-mono text-lg font-bold text-blue-600">
                    {validationReport.patient_guid}
                  </div>
                </div>
                
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-sm text-purple-500">Primary Prediction</div>
                  <div className="text-lg font-bold text-purple-600">
                    {validationReport.primary_prediction}
                  </div>
                </div>
                
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm text-gray-500">Overall Confidence</div>
                  <div className={`text-2xl font-bold ${getOverallStatusColor(validationReport.overall_confidence)}`}>
                    {(validationReport.overall_confidence * 100).toFixed(0)}%
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Service Validations */}
          <Card>
            <CardHeader>
              <CardTitle>Service-by-Service Validation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {validationReport.validations.map((validation, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(validation.status)}
                        <h4 className="font-semibold">{validation.service}</h4>
                        {getStatusBadge(validation.status)}
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-muted-foreground">Confidence</div>
                        <div className="font-mono font-bold">
                          {(validation.confidence * 100).toFixed(0)}%
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{validation.message}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Final Recommendation */}
          <Card>
            <CardHeader>
              <CardTitle>Clinical Recommendation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-blue-800 font-medium">
                  {validationReport.final_recommendation}
                </p>
              </div>
              
              <div className="mt-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  Generated on: {new Date(validationReport.timestamp).toLocaleString()}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Validation Metrics */}
          <Card>
            <CardHeader>
              <CardTitle>Validation Metrics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {validationReport.validations.filter(v => v.status === 'validated').length}
                  </div>
                  <div className="text-sm text-green-500">Validated</div>
                </div>
                
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">
                    {validationReport.validations.filter(v => v.status === 'warning').length}
                  </div>
                  <div className="text-sm text-yellow-500">Warnings</div>
                </div>
                
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    {validationReport.validations.filter(v => v.status === 'conflict').length}
                  </div>
                  <div className="text-sm text-red-500">Conflicts</div>
                </div>
                
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {validationReport.validations.length}
                  </div>
                  <div className="text-sm text-purple-500">Total Services</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};