
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertTriangle, Plus, TrendingUp } from 'lucide-react';
import { useRiskAnalysis } from '@/hooks/biomarkers/useRiskAnalysis';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';

const RiskAnalysisPanel: React.FC = () => {
  const { user } = useAuth();
  const { analyses, isLoading, addAnalysis } = useRiskAnalysis(user?.id);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateSampleAnalysis = async () => {
    if (!user?.id) return;
    
    setIsGenerating(true);
    try {
      const sampleAnalysis = {
        cardiovascular_risk_score: 15 + Math.random() * 50, // 15-65%
        cardiovascular_risk_level: Math.random() > 0.7 ? 'High' : Math.random() > 0.4 ? 'Moderate' : 'Low',
        diabetes_risk_score: 10 + Math.random() * 40, // 10-50%
        diabetes_risk_level: Math.random() > 0.6 ? 'High' : Math.random() > 0.3 ? 'Moderate' : 'Low',
        metabolic_risk_score: 20 + Math.random() * 45, // 20-65%
        metabolic_risk_level: Math.random() > 0.5 ? 'Moderate' : 'Low',
        hypertension_risk_score: 12 + Math.random() * 48, // 12-60%
        hypertension_risk_level: Math.random() > 0.6 ? 'High' : Math.random() > 0.3 ? 'Moderate' : 'Low',
        overall_health_risk_score: 18 + Math.random() * 42, // 18-60%
        overall_health_risk_level: Math.random() > 0.7 ? 'High' : Math.random() > 0.4 ? 'Moderate' : 'Low',
        risk_factors: {
          age_factor: Math.random() * 0.3,
          lifestyle_factor: Math.random() * 0.4,
          genetic_factor: Math.random() * 0.2,
          environmental_factor: Math.random() * 0.1
        },
        clinical_recommendations: [
          'Regular cardiovascular monitoring recommended',
          'Consider lifestyle modifications',
          'Follow-up in 3-6 months'
        ],
        lifestyle_recommendations: [
          'Increase physical activity to 150 minutes per week',
          'Adopt a Mediterranean-style diet',
          'Maintain healthy sleep patterns (7-9 hours)'
        ],
        follow_up_recommendations: [
          'Schedule comprehensive health assessment',
          'Monitor blood pressure regularly',
          'Track biomarker trends'
        ],
        confidence_breakdown: {
          data_quality: 0.92,
          model_accuracy: 0.88,
          completeness: 0.85
        },
        model_version: 'v2.1'
      };

      await addAnalysis(sampleAnalysis);
    } catch (error) {
      console.error('Error generating sample analysis:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const latestAnalysis = analyses[0];

  const getRiskColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'high': return 'text-red-600';
      case 'moderate': return 'text-orange-600';
      case 'low': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  const getRiskBadgeColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'moderate': return 'bg-orange-100 text-orange-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Risk Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-500" />
            AI-Powered Risk Analysis
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {analyses.length} analyses
            </Badge>
            <Button
              onClick={generateSampleAnalysis}
              disabled={isGenerating}
              size="sm"
              variant="outline"
            >
              <Plus className="h-4 w-4 mr-1" />
              {isGenerating ? 'Generating...' : 'Generate Sample'}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {analyses.length === 0 ? (
          <div className="text-center py-8">
            <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No risk analyses yet</p>
            <Button onClick={generateSampleAnalysis} disabled={isGenerating}>
              <Plus className="h-4 w-4 mr-2" />
              Generate Sample Analysis
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Latest Analysis Summary */}
            {latestAnalysis && (
              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <h4 className="font-medium text-purple-900 mb-3">Latest Risk Assessment</h4>
                
                {/* Risk Scores Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="text-center">
                    <div className={`text-lg font-bold ${getRiskColor(latestAnalysis.cardiovascular_risk_level)}`}>
                      {latestAnalysis.cardiovascular_risk_score.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-600">Cardiovascular</div>
                    <Badge className={`text-xs mt-1 ${getRiskBadgeColor(latestAnalysis.cardiovascular_risk_level)}`}>
                      {latestAnalysis.cardiovascular_risk_level}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <div className={`text-lg font-bold ${getRiskColor(latestAnalysis.diabetes_risk_level)}`}>
                      {latestAnalysis.diabetes_risk_score.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-600">Diabetes</div>
                    <Badge className={`text-xs mt-1 ${getRiskBadgeColor(latestAnalysis.diabetes_risk_level)}`}>
                      {latestAnalysis.diabetes_risk_level}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <div className={`text-lg font-bold ${getRiskColor(latestAnalysis.metabolic_risk_level)}`}>
                      {latestAnalysis.metabolic_risk_score.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-600">Metabolic</div>
                    <Badge className={`text-xs mt-1 ${getRiskBadgeColor(latestAnalysis.metabolic_risk_level)}`}>
                      {latestAnalysis.metabolic_risk_level}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <div className={`text-lg font-bold ${getRiskColor(latestAnalysis.overall_health_risk_level)}`}>
                      {latestAnalysis.overall_health_risk_score.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-600">Overall</div>
                    <Badge className={`text-xs mt-1 ${getRiskBadgeColor(latestAnalysis.overall_health_risk_level)}`}>
                      {latestAnalysis.overall_health_risk_level}
                    </Badge>
                  </div>
                </div>

                {/* Recommendations */}
                {latestAnalysis.clinical_recommendations && latestAnalysis.clinical_recommendations.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-purple-200">
                    <h5 className="text-sm font-medium text-purple-800 mb-2">Key Recommendations</h5>
                    <ul className="text-xs text-gray-600 space-y-1">
                      {latestAnalysis.clinical_recommendations.slice(0, 3).map((rec, index) => (
                        <li key={index} className="flex items-start">
                          <span className="text-purple-600 mr-2">•</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-3 text-xs text-gray-500">
                  Analyzed: {new Date(latestAnalysis.analysis_date).toLocaleString()}
                  <Badge variant="secondary" className="ml-2">
                    {latestAnalysis.model_version}
                  </Badge>
                </div>
              </div>
            )}

            {/* Recent Analyses List */}
            <div>
              <h4 className="font-medium mb-3">Recent Risk Analyses</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {analyses.slice(0, 5).map((analysis) => (
                  <div key={analysis.id} className="border rounded-lg p-3 bg-gray-50">
                    <div className="flex justify-between items-start">
                      <div className="grid grid-cols-3 gap-4 flex-1">
                        <div>
                          <span className="text-sm font-medium text-gray-600">CVD:</span>
                          <span className={`ml-1 font-bold ${getRiskColor(analysis.cardiovascular_risk_level)}`}>
                            {analysis.cardiovascular_risk_score.toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-600">Diabetes:</span>
                          <span className={`ml-1 font-bold ${getRiskColor(analysis.diabetes_risk_level)}`}>
                            {analysis.diabetes_risk_score.toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-600">Overall:</span>
                          <span className={`ml-1 font-bold ${getRiskColor(analysis.overall_health_risk_level)}`}>
                            {analysis.overall_health_risk_score.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-gray-500">
                          {new Date(analysis.analysis_date).toLocaleDateString()}
                        </div>
                        <Badge variant="outline" className="text-xs mt-1">
                          {analysis.model_version}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RiskAnalysisPanel;
