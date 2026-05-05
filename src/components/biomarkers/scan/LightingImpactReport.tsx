import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Sun, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { calculateLightingImpact, getImpactColor, BiomarkerImpact } from '@/utils/luxImpactCalculator';
import { Progress } from '@/components/ui/progress';

/**
 * Format biomarker names for better display
 */
function formatBiomarkerName(name: string): string {
  const nameMap: Record<string, string> = {
    'hba1c': 'HbA1c',
    'spo2': 'SpO₂',
    'oxygen_saturation': 'SpO₂',
    'heart_rate': 'Heart Rate',
    'hrv': 'HRV',
    'systolic_bp': 'Systolic BP',
    'diastolic_bp': 'Diastolic BP',
    'blood_pressure': 'Blood Pressure',
    'respiration_rate': 'Respiration Rate',
    'respiratory_rate': 'Respiration Rate',
    'temperature': 'Temperature',
    'hemoglobin': 'Hemoglobin',
    'total_cholesterol': 'Total Cholesterol',
    'blood_glucose': 'Blood Glucose',
  };
  
  return nameMap[name.toLowerCase()] || name.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
}

interface LightingImpactReportProps {
  lightingConditions: {
    lux: number;
    quality: string;
    signal_quality: string;
    recommendation: string;
  } | null;
  biomarkers: Record<string, any>;
  baseConfidence?: number;
}

export const LightingImpactReport: React.FC<LightingImpactReportProps> = ({
  lightingConditions,
  biomarkers,
  baseConfidence = 95
}) => {
  if (!lightingConditions || !biomarkers) return null;

  const impactReport = calculateLightingImpact(
    lightingConditions.lux,
    biomarkers,
    baseConfidence
  );

  const getOverallImpactBadge = () => {
    const colorMap = {
      minimal: 'bg-green-600',
      low: 'bg-blue-600',
      moderate: 'bg-yellow-600',
      significant: 'bg-orange-600',
      severe: 'bg-red-600'
    };
    
    return (
      <Badge className={`${colorMap[impactReport.overallImpact]} text-white`}>
        {impactReport.overallImpact.toUpperCase()} IMPACT
      </Badge>
    );
  };

  const getAlertVariant = () => {
    if (impactReport.overallImpact === 'severe' || impactReport.overallImpact === 'significant') {
      return 'destructive';
    }
    if (impactReport.overallImpact === 'moderate') {
      return 'default';
    }
    return 'default';
  };

  return (
    <div className="space-y-4 mb-6">
      {/* Overall Impact Alert */}
      <Alert variant={getAlertVariant()}>
        <Sun className="h-4 w-4" />
        <AlertTitle className="flex items-center gap-2">
          Lighting Impact Analysis
          {getOverallImpactBadge()}
        </AlertTitle>
        <AlertDescription>
          <div className="space-y-2 mt-2">
            <p className="font-medium">
              Scan performed at {lightingConditions.lux} lux ({lightingConditions.signal_quality})
            </p>
            <p>{impactReport.recommendation}</p>
            {impactReport.shouldRetakeScan && (
              <div className="flex items-start gap-2 mt-3 p-3 bg-red-50 border border-red-200 rounded">
                <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-900">Retake Recommended</p>
                  <p className="text-sm text-red-800">
                    Multiple biomarkers show significant lighting impact. For accurate results, 
                    please retake the scan in better lighting conditions (300+ lux).
                  </p>
                </div>
              </div>
            )}
          </div>
        </AlertDescription>
      </Alert>


      {/* Quick Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="bg-gray-50">
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold">{lightingConditions.lux}</div>
            <div className="text-xs text-muted-foreground">Lux Level</div>
          </CardContent>
        </Card>
        
        <Card className="bg-gray-50">
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold">{impactReport.averageConfidenceReduction}%</div>
            <div className="text-xs text-muted-foreground">Avg. Reduction</div>
          </CardContent>
        </Card>
        
        <Card className="bg-gray-50">
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold">
              {impactReport.biomarkerImpacts.filter(b => b.recommendRetake).length}
            </div>
            <div className="text-xs text-muted-foreground">High Impact</div>
          </CardContent>
        </Card>
        
        <Card className="bg-gray-50">
          <CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold">
              {impactReport.biomarkerImpacts.filter(b => !b.recommendRetake).length}
            </div>
            <div className="text-xs text-muted-foreground">Reliable</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
