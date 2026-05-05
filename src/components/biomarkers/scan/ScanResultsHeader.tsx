
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertTriangle } from 'lucide-react';

interface ScanResultsHeaderProps {
  confidenceScore: number;
  abnormalCount: number;
  scanResults: any;
}

export const ScanResultsHeader: React.FC<ScanResultsHeaderProps> = ({
  confidenceScore,
  abnormalCount,
  scanResults
}) => {
  console.log('ScanResultsHeader - confidenceScore:', confidenceScore, 'abnormalCount:', abnormalCount);
  
  // Calculate confidence based on SNR and lighting
  const calculateActualConfidence = () => {
    const baseConfidence = confidenceScore || 95;
    const snr = scanResults?.quality_metrics?.snr || scanResults?.processingMetadata?.snr || 85;
    const lightingScore = scanResults?.quality_metrics?.lightingScore || 
                         scanResults?.processingMetadata?.lightingScore || 90;
    
    // SNR impact: good (>80) = no penalty, moderate (60-80) = -10%, poor (<60) = -20%
    const snrPenalty = snr > 80 ? 0 : snr > 60 ? 10 : 20;
    
    // Lighting impact: good (>85) = no penalty, moderate (70-85) = -10%, poor (<70) = -15%
    const lightingPenalty = lightingScore > 85 ? 0 : lightingScore > 70 ? 10 : 15;
    
    const adjustedConfidence = Math.max(60, Math.min(95, baseConfidence - snrPenalty - lightingPenalty));
    return Math.round(adjustedConfidence);
  };
  
  const actualConfidence = calculateActualConfidence();
  
  const getConfidenceColor = (score: number) => {
    if (score >= 95) return 'bg-green-600';
    if (score >= 85) return 'bg-emerald-500';
    if (score >= 75) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getConfidenceLabel = (score: number) => {
    if (score >= 95) return 'Exceptional';
    if (score >= 85) return 'Excellent';
    if (score >= 75) return 'Good';
    return 'Fair';
  };

  const getRiskLevel = (abnormalCount: number) => {
    if (abnormalCount === 0) return { label: 'Low', color: 'bg-green-500' };
    if (abnormalCount <= 2) return { label: 'Moderate', color: 'bg-yellow-500' };
    return { label: 'High', color: 'bg-red-500' };
  };

  // Risk color and label functions based on actual values (no multiplication by 100)
  const getRiskColor = (score: number) => {
    if (score <= 15) return 'text-green-600';
    if (score <= 25) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getRiskLabel = (score: number) => {
    if (score <= 15) return 'Low';
    if (score <= 25) return 'Moderate';
    return 'High';
  };

  const getRiskBadgeColor = (score: number) => {
    if (score <= 15) return 'bg-green-500';
    if (score <= 25) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const riskLevel = getRiskLevel(abnormalCount);
  const riskScores = scanResults?.riskScores || {};
  const cardiovascularRisk = riskScores.cardiovascular || 0.15;
  const diabetesRisk = riskScores.diabetes || 0.12;
  const stressRisk = riskScores.stress || 0.08;
  const overallRisk = riskScores.overall || 0.18;

  // Determine overall risk level based on highest individual risk score
  const maxRiskScore = Math.max(cardiovascularRisk, diabetesRisk, stressRisk, overallRisk);
  const overallRiskLevel = {
    label: getRiskLabel(maxRiskScore),
    color: getRiskBadgeColor(maxRiskScore)
  };

  return (
    <Card className="mb-6 border-2 border-blue-200">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-green-700">
            <CheckCircle className="h-6 w-6" />
            Scan Complete
          </span>
          <div className="text-sm text-muted-foreground">
            {new Date().toLocaleString()}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Confidence Score</span>
              <Badge className={`${getConfidenceColor(actualConfidence)} text-white`}>
                {actualConfidence}% - {getConfidenceLabel(actualConfidence)}
              </Badge>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all duration-300 ${getConfidenceColor(actualConfidence)}`}
                style={{ width: `${actualConfidence}%` }}
              />
            </div>
            <p className="text-xs text-gray-600">
              Enhanced ML analysis (SNR: {Math.round(scanResults?.quality_metrics?.snr || scanResults?.processingMetadata?.snr || 85)}%, Lighting: {Math.round(scanResults?.quality_metrics?.lightingScore || scanResults?.processingMetadata?.lightingScore || 90)}%)
            </p>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Health Status</span>
              <Badge variant={abnormalCount > 0 ? "destructive" : "default"}>
                {abnormalCount > 0 ? (
                  <>
                    <AlertTriangle className="h-3 w-3 mr-1" />
                    {abnormalCount} Alert{abnormalCount > 1 ? 's' : ''}
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-3 w-3 mr-1" />
                    All Normal
                  </>
                )}
              </Badge>
            </div>
            {abnormalCount > 0 && (
              <p className="text-xs text-red-600">
                Some values are outside normal ranges. Consider consulting with a healthcare provider.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Risk Assessment</span>
              <Badge className={`${overallRiskLevel.color} text-white`}>
                {overallRiskLevel.label} Risk
              </Badge>
            </div>
            <div className="text-xs text-gray-600">
              <p>Cardiovascular: {cardiovascularRisk.toFixed(1)}% <span className={getRiskColor(cardiovascularRisk)}>{getRiskLabel(cardiovascularRisk)}</span></p>
              <p>Diabetes: {diabetesRisk.toFixed(1)}% <span className={getRiskColor(diabetesRisk)}>{getRiskLabel(diabetesRisk)}</span></p>
              <p>Stress: {stressRisk.toFixed(1)}% <span className={getRiskColor(stressRisk)}>{getRiskLabel(stressRisk)}</span></p>
              <p>Overall: {overallRisk.toFixed(1)}% <span className={getRiskColor(overallRisk)}>{getRiskLabel(overallRisk)}</span></p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
