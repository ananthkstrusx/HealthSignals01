
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, CheckCircle, FileText, Download, Activity } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface ClinicalInterpretationsPanelProps {
  scanResults: any;
}

export const ClinicalInterpretationsPanel: React.FC<ClinicalInterpretationsPanelProps> = ({
  scanResults
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [clinicalReport, setClinicalReport] = useState<string | null>(null);
  const { toast } = useToast();

  const generateClinicalReport = async () => {
    setIsGenerating(true);
    
    try {
      // Simulate report generation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const report = `
CLINICAL INTERPRETATION REPORT
Generated: ${new Date().toLocaleString()}

PATIENT SUMMARY:
- Scan Date: ${scanResults.scanDate || new Date().toLocaleDateString()}
- Confidence Score: ${scanResults.confidenceScore || 85}%

VITAL SIGNS ANALYSIS:
${scanResults.vitals?.heart_rate ? `• Heart Rate: ${scanResults.vitals.heart_rate} bpm` : ''}
${scanResults.vitals?.blood_pressure_systolic ? `• Blood Pressure: ${scanResults.vitals.blood_pressure_systolic}/${scanResults.vitals.blood_pressure_diastolic} mmHg` : ''}
${scanResults.vitals?.oxygen_saturation ? `• Oxygen Saturation: ${scanResults.vitals.oxygen_saturation}%` : ''}
${scanResults.vitals?.respiration_rate ? `• Respiration Rate: ${scanResults.vitals.respiration_rate} /min` : ''}

BIOMARKER ANALYSIS:
${scanResults.biomarkers?.hemoglobin ? `• Hemoglobin: ${scanResults.biomarkers.hemoglobin} g/dL` : ''}
${scanResults.biomarkers?.hba1c ? `• HbA1c: ${scanResults.biomarkers.hba1c}%` : ''}
${scanResults.biomarkers?.total_cholesterol ? `• Total Cholesterol: ${scanResults.biomarkers.total_cholesterol} mg/dL` : ''}
${scanResults.biomarkers?.blood_glucose ? `• Blood Glucose: ${scanResults.biomarkers.blood_glucose} mg/dL` : ''}

RISK ASSESSMENT:
${scanResults.risk_scores?.cardiovascular_risk ? `• Cardiovascular Risk: ${scanResults.risk_scores.cardiovascular_risk}%` : ''}
${scanResults.risk_scores?.metabolic_risk ? `• Metabolic Risk: ${scanResults.risk_scores.metabolic_risk}%` : ''}
${scanResults.risk_scores?.overall_health_risk ? `• Overall Health Risk: ${scanResults.risk_scores.overall_health_risk}%` : ''}

CLINICAL RECOMMENDATIONS:
• Continue monitoring vital signs regularly
• Maintain healthy lifestyle practices
• Follow up with healthcare provider for any concerning values
• Consider additional testing if risk factors are elevated

This report is for informational purposes only and should not replace professional medical advice.
      `;
      
      setClinicalReport(report);
      toast({
        title: "Clinical Report Generated",
        description: "Your clinical interpretation report has been generated successfully.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to generate clinical report. Please try again.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadReport = () => {
    if (!clinicalReport) return;
    
    const blob = new Blob([clinicalReport], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clinical-report-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    toast({
      title: "Report Downloaded",
      description: "Clinical report has been downloaded successfully.",
    });
  };

  const getInterpretationForBiomarker = (name: string, value: number) => {
    // Simple interpretation logic - you can enhance this
    const ranges: Record<string, { min: number; max: number; unit: string }> = {
      heart_rate: { min: 60, max: 100, unit: 'bpm' },
      blood_pressure_systolic: { min: 90, max: 120, unit: 'mmHg' },
      blood_pressure_diastolic: { min: 60, max: 80, unit: 'mmHg' },
      oxygen_saturation: { min: 94, max: 100, unit: '%' },
      respiration_rate: { min: 12, max: 20, unit: '/min' },
      hemoglobin: { min: 12, max: 17, unit: 'g/dL' },
      hba1c: { min: 4, max: 5.7, unit: '%' },
      total_cholesterol: { min: 125, max: 200, unit: 'mg/dL' },
      blood_glucose: { min: 70, max: 100, unit: 'mg/dL' }
    };

    const range = ranges[name];
    if (!range) return { status: 'normal', message: 'Within expected range' };

    if (value < range.min) return { status: 'low', message: `Below normal range (${range.min}-${range.max} ${range.unit})` };
    if (value > range.max) return { status: 'high', message: `Above normal range (${range.min}-${range.max} ${range.unit})` };
    return { status: 'normal', message: `Normal range (${range.min}-${range.max} ${range.unit})` };
  };

  // Normalize keys so ranges and displays align with Results view
  const normalizeKey = (key: string) => {
    switch (key) {
      case 'systolic_bp':
      case 'systolicBP':
        return 'blood_pressure_systolic';
      case 'diastolic_bp':
      case 'diastolicBP':
        return 'blood_pressure_diastolic';
      case 'heartRate':
        return 'heart_rate';
      case 'spO2':
      case 'oxygenSaturation':
        return 'oxygen_saturation';
      case 'respiratory_rate':
      case 'respirationRate':
        return 'respiration_rate';
      case 'temperature':
      case 'body_temperature':
        return 'body_temperature';
      case 'hbA1c':
        return 'hba1c';
      case 'totalCholesterol':
        return 'total_cholesterol';
      case 'bloodGlucose':
      case 'glucose':
        return 'blood_glucose';
      default:
        return key;
    }
  };

  // Safely extract and normalize values
  const rawVitals = scanResults.vitals || {};
  const rawBiomarkers = scanResults.biomarkers || {};
  const riskScores = scanResults.risk_scores || {};

  const vitals: Record<string, number> = Object.fromEntries(
    Object.entries(rawVitals)
      .filter(([, v]) => typeof v === 'number' && !isNaN(v as number))
      .map(([k, v]) => [normalizeKey(k), v as number])
  );

  const biomarkers: Record<string, number> = Object.fromEntries(
    Object.entries(rawBiomarkers)
      .filter(([, v]) => typeof v === 'number' && !isNaN(v as number))
      .map(([k, v]) => [normalizeKey(k), v as number])
  );

  const vitalsList = Object.entries(vitals);
  const biomarkersList = Object.entries(biomarkers);
  const riskScoresList = Object.entries(riskScores).filter(([_, v]) => typeof v === 'number' && !isNaN(v as number));


  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Clinical Interpretations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Button 
              onClick={generateClinicalReport}
              disabled={isGenerating}
              className="w-full"
            >
              <FileText className="h-4 w-4 mr-2" />
              {isGenerating ? 'Generating Report...' : 'Generate Clinical Report'}
            </Button>

            {clinicalReport && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold">Clinical Report Generated</h3>
                  <Button onClick={downloadReport} variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
                  <pre className="text-sm whitespace-pre-wrap">{clinicalReport}</pre>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vital Signs Interpretation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {vitalsList.length > 0 ? (
              vitalsList.map(([key, value]) => {
                const interpretation = getInterpretationForBiomarker(key, value as number);
                return (
                  <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="font-medium capitalize">{key.replace(/_/g, ' ')}</span>
                      <span className="text-sm text-gray-600">{String(value)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={interpretation.status === 'normal' ? 'default' : 'destructive'}>
                        {interpretation.status}
                      </Badge>
                      {interpretation.status === 'normal' ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-gray-500 text-center py-4">No vital signs data available</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Biomarker Interpretation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {biomarkersList.length > 0 ? (
              biomarkersList.map(([key, value]) => {
                const interpretation = getInterpretationForBiomarker(key, value as number);
                return (
                  <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="font-medium capitalize">{key.replace(/_/g, ' ')}</span>
                      <span className="text-sm text-gray-600">{String(value)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={interpretation.status === 'normal' ? 'default' : 'destructive'}>
                        {interpretation.status}
                      </Badge>
                      {interpretation.status === 'normal' ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-gray-500 text-center py-4">No biomarker data available</p>
            )}
          </div>
        </CardContent>
      </Card>

      {riskScoresList.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Risk Assessment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {riskScoresList.map(([key, value]) => {
                const riskLevel = (value as number) > 20 ? 'high' : (value as number) > 10 ? 'medium' : 'low';
                return (
                  <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="font-medium capitalize">{key.replace(/_/g, ' ')}</span>
                      <span className="text-sm text-gray-600">{String(value)}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={riskLevel === 'low' ? 'default' : 'destructive'}>
                        {riskLevel} risk
                      </Badge>
                      {riskLevel === 'low' ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
