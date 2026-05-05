import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Info, AlertTriangle, CheckCircle } from 'lucide-react';
import { BIOMARKER_DESCRIPTIONS } from '@/utils/vitalInterpretation';
import { interpretHRVMetric, generateClinicalDecisionSupport } from '@/components/hrv/ageSpecificHRV';

interface DetailedBiomarkerInterpretationProps {
  biomarker: {
    name: string;
    value: number;
    unit: string;
    status: 'normal' | 'low' | 'high' | 'elevated' | 'critical';
    interpretation?: string;
  };
  age?: number;
  gender?: 'male' | 'female';
}

export const DetailedBiomarkerInterpretation: React.FC<DetailedBiomarkerInterpretationProps> = ({
  biomarker,
  age,
  gender
}) => {
  const { name, value, unit, status } = biomarker;
  
  // Get detailed description for the biomarker
  const biomarkerKey = name.toLowerCase().replace(/\s+/g, '_').replace('/', '_').replace('-', '_');
  const description = BIOMARKER_DESCRIPTIONS[biomarkerKey as keyof typeof BIOMARKER_DESCRIPTIONS];
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'normal':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'low':
      case 'high':
      case 'elevated':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'low':
      case 'high':
      case 'elevated':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Special handling for HRV metrics with age/sex-specific interpretation
  const isHRVMetric = ['rmssd', 'sdnn', 'lf_hf_ratio', 'hf_power'].includes(biomarkerKey);
  let hrvInterpretation = null;
  
  if (isHRVMetric && age && gender) {
    const metric = biomarkerKey === 'lf_hf_ratio' ? 'lfHfRatio' : 
                   biomarkerKey === 'hf_power' ? 'hfPower' : 
                   biomarkerKey as 'rmssd' | 'sdnn';
    
    hrvInterpretation = interpretHRVMetric(metric, value, age, gender);
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">{name}</CardTitle>
          <div className="flex items-center gap-2">
            {getStatusIcon(status)}
            <Badge className={getStatusColor(status)}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Badge>
          </div>
        </div>
        <div className="text-2xl font-bold text-primary">
          {value} <span className="text-sm font-normal text-muted-foreground">{unit}</span>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* HRV-specific age/sex interpretation */}
        {hrvInterpretation && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-900 mb-2">Personalized Interpretation</h4>
            <p className="text-sm text-blue-800 mb-2">{hrvInterpretation.note}</p>
            {hrvInterpretation.percentile && (
              <Badge className="bg-blue-100 text-blue-800 border-blue-300">
                {hrvInterpretation.percentile}th percentile
              </Badge>
            )}
          </div>
        )}
        
        {/* General description */}
        {description && (
          <div>
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-500" />
              What This Means
            </h4>
            <p className="text-sm text-muted-foreground mb-3">
              {hrvInterpretation?.description || description.description}
            </p>
          </div>
        )}

        {/* Status-specific interpretation */}
        {(description || hrvInterpretation) && (
          <div>
            <h4 className="font-semibold mb-2">Clinical Significance</h4>
            <p className="text-sm text-muted-foreground">
              {hrvInterpretation?.clinicalSignificance || 
               (description && description[status as keyof typeof description]) ||
               'Please consult with a healthcare provider for detailed interpretation.'}
            </p>
          </div>
        )}

        {/* Reference ranges */}
        {description && !isHRVMetric && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <h4 className="font-semibold mb-2 text-sm">Reference Information</h4>
            <div className="space-y-1 text-xs text-muted-foreground">
              <p><strong>Normal:</strong> {description.normal}</p>
              {'low' in description && description.low && <p><strong>Low:</strong> {description.low}</p>}
              {'high' in description && description.high && <p><strong>High:</strong> {description.high}</p>}
              {'elevated' in description && description.elevated && <p><strong>Elevated:</strong> {description.elevated}</p>}
            </div>
          </div>
        )}

        {/* Additional interpretation from biomarker */}
        {biomarker.interpretation && !hrvInterpretation && (
          <div className="border-t pt-3">
            <h4 className="font-semibold mb-2 text-sm">Additional Notes</h4>
            <p className="text-sm text-muted-foreground">{biomarker.interpretation}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};