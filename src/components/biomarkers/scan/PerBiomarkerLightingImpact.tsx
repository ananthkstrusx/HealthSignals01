import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Info } from 'lucide-react';
import { calculateLightingImpact } from '@/utils/luxImpactCalculator';

interface PerBiomarkerLightingImpactProps {
  lightingConditions: {
    lux: number;
    quality: string;
    signal_quality: string;
    recommendation: string;
  } | null;
  biomarkers: Record<string, any>;
  baseConfidence?: number;
}

export const PerBiomarkerLightingImpact: React.FC<PerBiomarkerLightingImpactProps> = ({
  lightingConditions,
  biomarkers,
  baseConfidence = 85
}) => {
  if (!lightingConditions) return null;

  const { lux } = lightingConditions;
  const impactReport = calculateLightingImpact(lux, biomarkers, baseConfidence);

  // Map biomarker names to display names (Bilirubin removed per governance)
  const biomarkerDisplayNames: Record<string, string> = {
    heartRate: 'HeartRate',
    heart_rate: 'HeartRate',
    systolic_bp: 'SystolicBP',
    systolicBP: 'SystolicBP',
    diastolic_bp: 'DiastolicBP',
    diastolicBP: 'DiastolicBP',
    respiration_rate: 'RespirationRate',
    respiratory_rate: 'RespirationRate',
    respirationRate: 'RespirationRate',
    oxygen_saturation: 'OxygenSaturation',
    oxygenSaturation: 'OxygenSaturation',
    spO2: 'OxygenSaturation',
    hemoglobin: 'Hemoglobin',
    hba1c: 'HbA1c',
    hbA1c: 'HbA1c',
    blood_glucose: 'BloodGlucose',
    glucose: 'BloodGlucose',
    total_cholesterol: 'TotalCholesterol',
    totalCholesterol: 'TotalCholesterol'
  };

  const getImpactColor = (impactLevel: string) => {
    switch (impactLevel) {
      case 'none':
        return 'text-green-600';
      case 'minimal':
        return 'text-green-600';
      case 'low':
        return 'text-yellow-600';
      case 'moderate':
        return 'text-orange-600';
      case 'high':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getImpactMessage = (impactLevel: string) => {
    switch (impactLevel) {
      case 'none':
      case 'minimal':
        return 'Minimal lighting impact - reading is reliable';
      case 'low':
        return 'Low lighting impact - reading is acceptable';
      case 'moderate':
        return 'Moderate lighting impact - consider retaking in better light';
      case 'high':
        return 'High lighting impact - retake recommended';
      default:
        return 'Impact unknown';
    }
  };

  const getAdjustmentText = (confidenceReduction: number) => {
    if (confidenceReduction === 0) return 'none';
    return `-${confidenceReduction.toFixed(1)}%`;
  };

  return (
    <Card className="mb-4 border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Info className="h-4 w-4" />
          Per-Biomarker Lighting Impact
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Average confidence reduction: {impactReport.averageConfidenceReduction.toFixed(1)}%
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {impactReport.biomarkerImpacts.map((impact) => {
          const displayName = biomarkerDisplayNames[impact.biomarker] || impact.biomarker;
          const confidenceReduction = impact.baseConfidence - impact.luxAdjustedConfidence;
          const adjustedConfidence = impact.luxAdjustedConfidence;
          
          return (
            <div key={impact.biomarker} className="space-y-2 pb-3 border-b border-border/30 last:border-0 last:pb-0">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="font-medium text-sm">{displayName}</h4>
                  <p className={`text-sm ${getImpactColor(impact.impactLevel)}`}>
                    {getImpactMessage(impact.impactLevel)}
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-sm">{adjustedConfidence.toFixed(0)}%</div>
                  <div className="text-xs text-muted-foreground">confidence</div>
                </div>
              </div>
              
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Lighting-adjusted confidence</span>
                <span className={confidenceReduction === 0 ? 'text-muted-foreground' : 'text-orange-600'}>
                  {getAdjustmentText(confidenceReduction)}
                </span>
              </div>
              
              <Progress 
                value={adjustedConfidence} 
                className="h-2"
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
