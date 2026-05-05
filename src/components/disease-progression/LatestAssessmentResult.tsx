
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Shield, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { AIIndicatorBadge, AIDisclaimerBanner } from '@/components/ai';

interface LatestAssessmentResultProps {
  diseaseType: string;
  riskScore?: number;
  riskLevel?: string;
  program?: string;
  recommendations?: string[];
  lastAssessmentDate?: string;
}

export function LatestAssessmentResult({
  diseaseType,
  riskScore,
  riskLevel,
  program,
  recommendations,
  lastAssessmentDate
}: LatestAssessmentResultProps) {
  // Don't render the component if there's no valid risk score data
  if (riskScore === undefined || riskScore === null) {
    return null;
  }

  const getRiskLevelColor = (level?: string) => {
    switch (level?.toLowerCase()) {
      case 'low': return 'text-green-600';
      case 'moderate': return 'text-yellow-600';
      case 'high': return 'text-orange-600';
      case 'very_high': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const formatRiskLevel = (level?: string) => {
    if (!level) return 'Unknown Risk';
    return level.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  // Filter out empty recommendations and ensure we have meaningful content
  const validRecommendations = recommendations?.filter(rec => 
    rec && rec.trim().length > 0 && !rec.toLowerCase().includes('not available')
  ) || [];

  console.log('LatestAssessmentResult props:', {
    diseaseType,
    riskScore,
    riskLevel,
    program,
    recommendations: validRecommendations,
    lastAssessmentDate
  });

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="flex flex-row items-center space-y-0 pb-3">
        <TrendingUp className="h-5 w-5 mr-2 text-primary" />
        <CardTitle className="text-lg flex items-center gap-2">
          Latest Assessment Result
          <AIIndicatorBadge />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground mb-1">
            <Shield className="h-3 w-3 text-primary/70" />
            Estimated Overall Risk Score (AI Indicator)
          </div>
          <div className="text-4xl font-bold text-primary">
            {Math.round(riskScore)}%
          </div>
          <div className={`text-sm font-medium ${getRiskLevelColor(riskLevel)}`}>
            {formatRiskLevel(riskLevel)}
          </div>
        </div>
        <AIDisclaimerBanner compact />

        {program && (
          <div className="text-center">
            <div className="text-sm text-muted-foreground mb-1">Program:</div>
            <Badge variant="secondary" className="text-sm">
              {program}
            </Badge>
          </div>
        )}

        {lastAssessmentDate && (
          <div className="text-center text-xs text-muted-foreground">
            Last assessed: {new Date(lastAssessmentDate).toLocaleDateString()}
          </div>
        )}

        {validRecommendations.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm font-medium">Key Recommendations:</div>
            <div className="space-y-1">
              {validRecommendations.slice(0, 3).map((rec, index) => (
                <div key={index} className="text-xs text-muted-foreground p-2 bg-gray-50 rounded">
                  • {rec.length > 100 ? `${rec.substring(0, 100)}...` : rec}
                </div>
              ))}
              {validRecommendations.length > 3 && (
                <div className="text-xs text-muted-foreground text-center">
                  +{validRecommendations.length - 3} more recommendations
                </div>
              )}
            </div>
          </div>
        )}

        {validRecommendations.length === 0 && (
          <div className="text-center text-xs text-muted-foreground">
            No specific recommendations available
          </div>
        )}
      </CardContent>
    </Card>
  );
}
