import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Heart, TrendingUp, Info, AlertTriangle, CheckCircle } from 'lucide-react';
import { interpretHRVMetric, generateClinicalDecisionSupport, HRVPersonalizedInterpretation } from '@/components/hrv/ageSpecificHRV';

interface HRVDetailedAnalysisProps {
  metrics: {
    sdnn?: number;
    rmssd?: number;
    lfHfRatio?: number;
    hfPower?: number;
  };
  age?: number;
  gender?: 'male' | 'female';
  className?: string;
}

export const HRVDetailedAnalysis: React.FC<HRVDetailedAnalysisProps> = ({
  metrics,
  age,
  gender,
  className
}) => {
  if (!age || !gender) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-red-500" />
            HRV Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Age and gender information required for personalized HRV interpretation.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const interpretations: HRVPersonalizedInterpretation[] = [];
  
  if (metrics.rmssd) {
    interpretations.push(interpretHRVMetric('rmssd', metrics.rmssd, age, gender));
  }
  if (metrics.sdnn) {
    interpretations.push(interpretHRVMetric('sdnn', metrics.sdnn, age, gender));
  }
  if (metrics.lfHfRatio) {
    interpretations.push(interpretHRVMetric('lfHfRatio', metrics.lfHfRatio, age, gender));
  }
  if (metrics.hfPower) {
    interpretations.push(interpretHRVMetric('hfPower', metrics.hfPower, age, gender));
  }

  const clinicalRecommendations = generateClinicalDecisionSupport(interpretations);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'excellent':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'normal':
        return <CheckCircle className="h-4 w-4 text-blue-600" />;
      case 'low':
      case 'abnormal':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default:
        return <Info className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'normal':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'low':
      case 'abnormal':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPercentileProgress = (percentile?: number) => {
    return percentile || 0;
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-red-500" />
          Age- & Gender-Specific HRV Analysis
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Personalized interpretation for {gender}, age {age}
        </p>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* HRV Metrics */}
        <div className="grid gap-4">
          {interpretations.map((interpretation, index) => (
            <div key={index} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold">{interpretation.metric}</h4>
                  {getStatusIcon(interpretation.status)}
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">{interpretation.value.toFixed(interpretation.metric === 'LF/HF Ratio' ? 2 : 0)}</div>
                  <Badge className={getStatusColor(interpretation.status)}>
                    {interpretation.status.charAt(0).toUpperCase() + interpretation.status.slice(1)}
                  </Badge>
                </div>
              </div>

              {/* Percentile progress for time-domain metrics */}
              {interpretation.percentile && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Percentile for your age/gender</span>
                    <span className="font-semibold">{interpretation.percentile}th percentile</span>
                  </div>
                  <Progress value={getPercentileProgress(interpretation.percentile)} className="h-2" />
                </div>
              )}

              {/* Personalized note */}
              <div className="bg-blue-50 border border-blue-200 rounded p-3">
                <p className="text-sm font-medium text-blue-900">{interpretation.note}</p>
              </div>

              {/* Description */}
              <div>
                <p className="text-sm text-muted-foreground mb-2">{interpretation.description}</p>
                <p className="text-sm font-medium">{interpretation.clinicalSignificance}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Clinical Decision Support */}
        {clinicalRecommendations.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-500" />
              Clinical Decision Support
            </h4>
            {clinicalRecommendations.map((recommendation, index) => (
              <Alert key={index} className="border-blue-200 bg-blue-50">
                <AlertTriangle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  {recommendation}
                </AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        {/* Reference Information */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-semibold mb-2 flex items-center gap-2">
            <Info className="h-4 w-4 text-gray-600" />
            Reference Information
          </h4>
          <div className="text-sm text-muted-foreground space-y-1">
            <p><strong>Excellent:</strong> &gt;90th percentile for age/gender</p>
            <p><strong>Normal:</strong> ~50th percentile for age/gender</p>
            <p><strong>Low:</strong> &lt;10th percentile for age/gender</p>
            <p className="mt-2 text-xs">
              {gender === 'female' 
                ? 'Women generally have higher HF power and lower LF/HF ratio compared to men.'
                : 'Men typically have different HRV patterns compared to women of the same age.'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};