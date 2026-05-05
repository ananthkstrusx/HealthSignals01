import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, TrendingUp, AlertTriangle, CheckCircle, Activity, Heart } from 'lucide-react';
import type { HRVAnalysisResult } from '@/services/hrv/forecuraHRVService';

interface HRVInsightsProps {
  analyses: any[];
  latestAnalysis: HRVAnalysisResult | null;
}

const HRVInsights: React.FC<HRVInsightsProps> = ({ analyses, latestAnalysis }) => {
  const generateAIInsights = () => {
    if (!latestAnalysis || analyses.length === 0) return [];

    const insights = [];
    const metrics = latestAnalysis.metrics;

    // SDNN Insights
    if (metrics.sdnn < 30) {
      insights.push({
        type: 'warning',
        title: 'Low Overall HRV',
        description: 'Your SDNN indicates reduced heart rate variability. Consider stress management techniques and regular exercise.',
        recommendation: 'Practice deep breathing exercises and ensure adequate sleep (7-9 hours).',
        icon: AlertTriangle,
        color: 'text-amber-600'
      });
    } else if (metrics.sdnn > 50) {
      insights.push({
        type: 'positive',
        title: 'Excellent HRV',
        description: 'Your SDNN indicates healthy heart rate variability, suggesting good cardiovascular fitness.',
        recommendation: 'Maintain your current lifestyle and exercise routine.',
        icon: CheckCircle,
        color: 'text-green-600'
      });
    }

    // RMSSD Insights
    if (metrics.rmssd < 20) {
      insights.push({
        type: 'warning',
        title: 'Reduced Parasympathetic Activity',
        description: 'Low RMSSD suggests reduced vagal tone, which may indicate stress or overtraining.',
        recommendation: 'Incorporate relaxation techniques like meditation or yoga into your routine.',
        icon: Heart,
        color: 'text-red-600'
      });
    } else if (metrics.rmssd > 40) {
      insights.push({
        type: 'positive',
        title: 'Strong Recovery Capacity',
        description: 'High RMSSD indicates good parasympathetic activity and recovery capacity.',
        recommendation: 'Your body shows good stress resilience. Continue current recovery practices.',
        icon: CheckCircle,
        color: 'text-green-600'
      });
    }

    // Trend Analysis
    if (analyses.length >= 3) {
      const recent = analyses.slice(0, 3);
      const avgSDNN = recent.reduce((sum, a) => sum + a.sdnn, 0) / recent.length;
      const oldAvg = analyses.length > 6 ? 
        analyses.slice(3, 6).reduce((sum, a) => sum + a.sdnn, 0) / 3 : avgSDNN;
      
      const trendChange = ((avgSDNN - oldAvg) / oldAvg) * 100;
      
      if (trendChange > 10) {
        insights.push({
          type: 'positive',
          title: 'Improving HRV Trend',
          description: `Your HRV has improved by ${Math.round(trendChange)}% over recent measurements.`,
          recommendation: 'Keep up your current health and fitness routine.',
          icon: TrendingUp,
          color: 'text-green-600'
        });
      } else if (trendChange < -10) {
        insights.push({
          type: 'warning',
          title: 'Declining HRV Trend',
          description: `Your HRV has decreased by ${Math.round(Math.abs(trendChange))}% recently.`,
          recommendation: 'Consider evaluating stress levels, sleep quality, and recovery practices.',
          icon: AlertTriangle,
          color: 'text-amber-600'
        });
      }
    }

    // LF/HF Ratio Insights
    if (metrics.lfHfRatio && metrics.lfHfRatio > 2.5) {
      insights.push({
        type: 'warning',
        title: 'Sympathetic Dominance',
        description: 'High LF/HF ratio suggests elevated sympathetic nervous system activity.',
        recommendation: 'Focus on stress reduction and relaxation techniques to improve autonomic balance.',
        icon: Activity,
        color: 'text-red-600'
      });
    } else if (metrics.lfHfRatio && metrics.lfHfRatio < 0.5) {
      insights.push({
        type: 'info',
        title: 'Parasympathetic Dominance',
        description: 'Low LF/HF ratio may indicate parasympathetic dominance or potential fatigue.',
        recommendation: 'Ensure adequate physical activity and monitor energy levels.',
        icon: Heart,
        color: 'text-blue-600'
      });
    }

    return insights;
  };

  const calculateHRVScore = () => {
    if (!latestAnalysis) return 0;
    
    const metrics = latestAnalysis.metrics;
    let score = 0;
    
    // SDNN contribution (40%)
    if (metrics.sdnn > 50) score += 40;
    else if (metrics.sdnn > 30) score += 30;
    else if (metrics.sdnn > 20) score += 20;
    else score += 10;
    
    // RMSSD contribution (40%)
    if (metrics.rmssd > 40) score += 40;
    else if (metrics.rmssd > 25) score += 30;
    else if (metrics.rmssd > 15) score += 20;
    else score += 10;
    
    // Signal quality contribution (20%)
    score += latestAnalysis.signalQuality * 20;
    
    return Math.min(100, Math.round(score));
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-blue-600';
    if (score >= 40) return 'text-amber-600';
    return 'text-red-600';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Attention';
  };

  const insights = generateAIInsights();
  const hrvScore = calculateHRVScore();

  return (
    <div className="space-y-6">
      {/* HRV Score Card */}
      {latestAnalysis && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              HRV Health Score
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <div className={`text-4xl font-bold ${getScoreColor(hrvScore)}`}>
                {hrvScore}
              </div>
              <div className="text-lg font-medium text-muted-foreground">
                {getScoreLabel(hrvScore)}
              </div>
            </div>
            
            <Progress value={hrvScore} className="h-3" />
            
            <div className="grid grid-cols-4 gap-2 text-xs text-center">
              <div>
                <div className="text-red-600 font-medium">0-39</div>
                <div className="text-muted-foreground">Needs Attention</div>
              </div>
              <div>
                <div className="text-amber-600 font-medium">40-59</div>
                <div className="text-muted-foreground">Fair</div>
              </div>
              <div>
                <div className="text-blue-600 font-medium">60-79</div>
                <div className="text-muted-foreground">Good</div>
              </div>
              <div>
                <div className="text-green-600 font-medium">80-100</div>
                <div className="text-muted-foreground">Excellent</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Insights */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">AI-Powered Insights</h3>
        
        {insights.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">
                {analyses.length === 0 
                  ? 'Generate more HRV data to receive personalized insights'
                  : 'Your HRV appears normal. Keep monitoring for trends.'
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          insights.map((insight, index) => (
            <Card key={index}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <insight.icon className={`h-5 w-5 ${insight.color}`} />
                  {insight.title}
                  <Badge variant={insight.type === 'positive' ? 'default' : insight.type === 'warning' ? 'secondary' : 'outline'}>
                    {insight.type === 'positive' ? 'Good' : insight.type === 'warning' ? 'Action Needed' : 'Info'}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-muted-foreground mb-3">
                  {insight.description}
                </p>
                <div className="bg-muted/50 p-3 rounded-lg">
                  <p className="text-sm font-medium">Recommendation:</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {insight.recommendation}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Age-Adjusted Insights */}
      {latestAnalysis?.classification.ageGroup && (
        <Card>
          <CardHeader>
            <CardTitle>Age-Adjusted Analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Age Group:</span>
              <Badge variant="outline">{latestAnalysis.classification.ageGroup}</Badge>
            </div>
            
            {latestAnalysis.classification.ageAdjustedPercentile && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Percentile for Age:</span>
                  <span className="font-medium">
                    {latestAnalysis.classification.ageAdjustedPercentile}th percentile
                  </span>
                </div>
                <Progress value={latestAnalysis.classification.ageAdjustedPercentile} className="h-2" />
                <p className="text-xs text-muted-foreground">
                  {latestAnalysis.classification.ageAdjustedPercentile > 50 
                    ? 'Above average for your age group'
                    : 'Below average for your age group'
                  }
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Data Quality Assessment */}
      {latestAnalysis && (
        <Card>
          <CardHeader>
            <CardTitle>Data Quality Assessment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Signal Quality</span>
                  <span className="font-medium">{Math.round(latestAnalysis.signalQuality * 100)}%</span>
                </div>
                <Progress value={latestAnalysis.signalQuality * 100} className="h-2" />
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Analysis Confidence</span>
                  <span className="font-medium">{Math.round(latestAnalysis.confidenceScore * 100)}%</span>
                </div>
                <Progress value={latestAnalysis.confidenceScore * 100} className="h-2" />
              </div>
            </div>
            
            <div className="text-sm text-muted-foreground">
              <p>
                {latestAnalysis.signalQuality > 0.9 && latestAnalysis.confidenceScore > 0.8
                  ? 'High quality data with reliable analysis results.'
                  : latestAnalysis.signalQuality > 0.7 || latestAnalysis.confidenceScore > 0.7
                  ? 'Good quality data. Results are reliable.'
                  : 'Moderate quality data. Consider repeating measurement for better accuracy.'
                }
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default HRVInsights;