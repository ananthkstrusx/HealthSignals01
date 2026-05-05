
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Heart, Droplets, Activity, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';
import type { RiskAssessment } from '@/hooks/biomarkers/useRiskAssessments';

interface RiskAssessmentPanelProps {
  riskAssessment: RiskAssessment | null;
  isLoading: boolean;
}

// Helper function to format numbers to 2 decimal places
const formatNumber = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return '0.00';
  return Number(value).toFixed(2);
};

// Helper function to format percentages (multiply by 100 to get correct percentage)
const formatPercentage = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return '0.00';
  return `${(Number(value) * 100).toFixed(2)}%`;
};

const RiskAssessmentPanel: React.FC<RiskAssessmentPanelProps> = ({
  riskAssessment,
  isLoading
}) => {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!riskAssessment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Complete a biomarker scan to see your risk assessment
          </p>
        </CardContent>
      </Card>
    );
  }

  const getRiskColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'high': return 'destructive';
      case 'moderate': return 'secondary';
      case 'low-moderate': return 'outline';
      default: return 'default';
    }
  };

  const getRiskIcon = (level: string) => {
    switch (level.toLowerCase()) {
      case 'high': return AlertTriangle;
      case 'moderate': return TrendingUp;
      default: return CheckCircle;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Risk Assessment Overview - Forecura Proprietary Platform
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Cardiac Risk */}
            <div className="bg-red-50 rounded-lg p-4 text-center">
              <Heart className="h-8 w-8 text-red-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-red-600 mb-1">
                {formatPercentage(riskAssessment.cardiac_risk_score)}
              </div>
              <div className="text-sm text-red-700 mb-2">Cardiac Risk</div>
              <Badge variant={getRiskColor(riskAssessment.cardiac_risk_level)} className="text-xs">
                {riskAssessment.cardiac_risk_level}
              </Badge>
            </div>

            {/* Diabetes Risk */}
            <div className="bg-yellow-50 rounded-lg p-4 text-center">
              <Droplets className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-yellow-600 mb-1">
                {formatPercentage(riskAssessment.diabetes_risk_score)}
              </div>
              <div className="text-sm text-yellow-700 mb-2">Diabetes Risk</div>
              <Badge variant={getRiskColor(riskAssessment.diabetes_risk_level)} className="text-xs">
                {riskAssessment.diabetes_risk_level}
              </Badge>
            </div>

            {/* Cardiovascular Risk */}
            <div className="bg-orange-50 rounded-lg p-4 text-center">
              <Activity className="h-8 w-8 text-orange-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-orange-600 mb-1">
                {formatPercentage(riskAssessment.cardiovascular_risk_score)}
              </div>
              <div className="text-sm text-orange-700 mb-2">Cardiovascular</div>
              <Badge variant={getRiskColor(riskAssessment.cardiovascular_risk_level)} className="text-xs">
                {riskAssessment.cardiovascular_risk_level}
              </Badge>
            </div>

            {/* Metabolic Risk */}
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <TrendingUp className="h-8 w-8 text-blue-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-blue-600 mb-1">
                {formatPercentage(riskAssessment.metabolic_risk_score)}
              </div>
              <div className="text-sm text-blue-700 mb-2">Metabolic Risk</div>
              <Badge variant={getRiskColor(riskAssessment.metabolic_risk_level)} className="text-xs">
                {riskAssessment.metabolic_risk_level}
              </Badge>
            </div>
          </div>

          {/* Overall Risk */}
          <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-purple-900">Overall Health Risk</h4>
                <p className="text-sm text-purple-700">Composite risk assessment</p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-purple-600">
                  {formatPercentage(riskAssessment.overall_health_risk_score)}
                </div>
                <Badge variant={getRiskColor(riskAssessment.overall_health_risk_level)} className="mt-1">
                  {riskAssessment.overall_health_risk_level} Risk
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI-Enhanced Risk Factors */}
      {Object.keys(riskAssessment.risk_factors).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Identified Risk Factors
              <Badge variant="outline" className="text-xs">AI-Enhanced</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-2">
              {Object.entries(riskAssessment.risk_factors).map(([factor, value], index) => (
                value && (
                  <Alert key={index}>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      {factor.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                    </AlertDescription>
                  </Alert>
                )
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI-Powered Health Recommendations */}
      {riskAssessment.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Health Recommendations
              <Badge variant="outline" className="text-xs">AI-Powered</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {riskAssessment.recommendations.map((recommendation, index) => (
                <Alert key={index} className="border-l-4 border-l-blue-500">
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription className="font-medium">
                    {recommendation}
                  </AlertDescription>
                </Alert>
              ))}
            </div>
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-700">
                💡 These recommendations are generated using advanced AI analysis of your biomarker data and evidence-based medical guidelines. 
                Always consult with your healthcare provider before making significant health changes.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default RiskAssessmentPanel;
