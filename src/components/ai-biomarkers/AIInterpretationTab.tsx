import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Brain, TrendingUp, AlertTriangle, Target, Sparkles, Calendar, Activity } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useBiomarkerReadings } from '@/hooks/useBiomarkerReadings';

interface HealthInsight {
  overallInsight: string;
  keyPatterns: Array<{
    trend: string;
    description: string;
    metric: string;
  }>;
  predictions: Array<{
    metric: string;
    prediction: string;
    confidence: string;
    timeframe: string;
  }>;
  riskAlerts: Array<{
    description: string;
    level: 'low' | 'moderate' | 'high';
    category: string;
    action: string;
  }>;
  recommendations: Array<{
    priority: string;
    description: string;
    title: string;
    category: string;
    expectedImpact: string;
  }>;
  metadata?: any;
}

export const AIInterpretationTab: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { latestReading } = useBiomarkerReadings(user?.id);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter' | 'year' | 'all'>('month');
  const [focusArea, setFocusArea] = useState<'comprehensive' | 'cardiovascular' | 'metabolic' | 'cognitive'>('comprehensive');
  const [insights, setInsights] = useState<HealthInsight | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const generateInsights = async () => {
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to view AI insights",
        variant: "destructive"
      });
      return;
    }

    if (!latestReading) {
      toast({
        title: "No Data Available",
        description: "Please complete a biomarker scan first",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('health-trend-predictions', {
        body: { 
          userId: user.id, 
          timeRange, 
          focusArea: focusArea === 'comprehensive' ? undefined : focusArea,
          latestReading: {
            scanDate: latestReading.scan_date,
            vitals: latestReading.vitals,
            biomarkers: latestReading.biomarkers,
            riskScores: latestReading.risk_scores,
            confidenceScore: latestReading.confidence_score
          }
        }
      });

      if (error) throw error;
      
      // Handle both direct data or nested insights
      const insightsData = data.insights || data;
      console.log('AI Insights received:', insightsData);
      setInsights(insightsData);
      
      toast({
        title: "AI Insights Generated",
        description: "Your personalized health analysis is ready",
      });
    } catch (error) {
      console.error('Error generating insights:', error);
      toast({
        title: "Analysis Failed",
        description: "Could not generate AI insights. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-destructive bg-destructive/10 border-destructive/20';
      case 'moderate': return 'text-orange-600 bg-orange-50 border-orange-200 dark:text-orange-400 dark:bg-orange-950 dark:border-orange-800';
      case 'low': return 'text-yellow-600 bg-yellow-50 border-yellow-200 dark:text-yellow-400 dark:bg-yellow-950 dark:border-yellow-800';
      default: return 'text-muted-foreground bg-muted border-border';
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 p-4 sm:p-6">
      {/* Disclaimer */}
      <Alert className="border-primary/30 bg-primary/5">
        <Brain className="h-4 w-4" />
        <AlertDescription className="text-xs sm:text-sm">
          <strong>Medical Disclaimer:</strong> This AI-powered analysis is for informational purposes only and should not be considered medical advice. 
          Always consult with qualified healthcare professionals for diagnosis and treatment decisions. The predictions and recommendations are based 
          on historical data patterns and should be used as a supplement to, not a replacement for, professional medical guidance.
        </AlertDescription>
      </Alert>

      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2 text-foreground">
            <Brain className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
            AI Health Interpretation
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Trend-based AI analysis using current and past biomarker data — not a single reading
          </p>
        </div>
        {latestReading && (
          <Badge variant="outline" className="w-fit">
            <Activity className="h-3 w-3 mr-1" />
            Latest scan available
          </Badge>
        )}
      </div>

      {/* Controls */}
      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg">Analysis Settings</CardTitle>
          <CardDescription className="text-xs sm:text-sm">Configure your AI health analysis</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                Time Range
              </label>
              <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
                <SelectTrigger className="touch-manipulation min-h-[44px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">Past Week</SelectItem>
                  <SelectItem value="month">Past Month</SelectItem>
                  <SelectItem value="quarter">Past Quarter</SelectItem>
                  <SelectItem value="year">Past Year</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                Focus Area
              </label>
              <Select value={focusArea} onValueChange={(value: any) => setFocusArea(value)}>
                <SelectTrigger className="touch-manipulation min-h-[44px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="comprehensive">Comprehensive</SelectItem>
                  <SelectItem value="cardiovascular">Cardiovascular</SelectItem>
                  <SelectItem value="metabolic">Metabolic</SelectItem>
                  <SelectItem value="cognitive">Cognitive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button 
            onClick={generateInsights} 
            disabled={isLoading || !latestReading}
            className="w-full touch-manipulation min-h-[44px]"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            {isLoading ? 'Generating Insights...' : 'Generate AI Insights'}
          </Button>

          {!latestReading && (
            <Alert>
              <AlertDescription className="text-sm">
                Complete a biomarker scan first to enable AI interpretation
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Insights Display */}
      {insights && !isLoading && (
        <div className="space-y-4">
          {/* Overall Insight */}
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <Brain className="h-5 w-5 text-primary" />
                Overall Health Insight
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm sm:text-base text-foreground leading-relaxed">
                {insights.overallInsight}
              </p>
            </CardContent>
          </Card>

          {/* Key Patterns */}
          {insights.keyPatterns && insights.keyPatterns.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Key Patterns Detected
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Insights derived from current and past readings over the selected time range
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {insights.keyPatterns.map((pattern, idx) => (
                    <div key={idx} className="p-3 border rounded-lg bg-muted/50">
                      <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
                        <p className="font-medium text-sm sm:text-base">{pattern.metric}</p>
                        <Badge variant="outline" className="text-xs capitalize">
                          {pattern.trend}
                        </Badge>
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground">{pattern.description}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Predictions */}
          {insights.predictions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Activity className="h-5 w-5 text-primary" />
                  Trend-Based Health Predictions
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Forecasts grounded in your current and historical biomarker trends, not a single data point
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-3">
                  {insights.predictions.map((pred, idx) => (
                    <div key={idx} className="p-3 sm:p-4 border rounded-lg bg-background/50">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm sm:text-base">{pred.metric}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground mt-1">{pred.prediction}</p>
                        </div>
                        <Badge variant="outline" className="text-xs whitespace-nowrap">
                          {pred.confidence}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Risk Alerts */}
          {insights.riskAlerts && insights.riskAlerts.length > 0 && (
            <Card className="border-orange-200 dark:border-orange-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  Risk Alerts
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Alerts reflect sustained patterns and trend shifts rather than isolated values
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {insights.riskAlerts.map((alert, idx) => (
                    <div key={idx} className={`p-3 sm:p-4 border rounded-lg ${getSeverityColor(alert.level)}`}>
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 mt-1 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <p className="font-medium text-sm sm:text-base">{alert.category}</p>
                            <Badge variant="outline" className="text-xs capitalize">
                              {alert.level} risk
                            </Badge>
                          </div>
                          <p className="text-xs sm:text-sm mb-2">{alert.description}</p>
                          <p className="text-xs sm:text-sm font-medium">
                            <span className="text-muted-foreground">Action: </span>
                            {alert.action}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          {insights.recommendations && insights.recommendations.length > 0 && (
            <Card className="border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Target className="h-5 w-5 text-green-600" />
                  Personalized Recommendations
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Suggested actions are based on longitudinal trends and your selected time window
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {insights.recommendations.map((rec, idx) => (
                    <div key={idx} className="p-3 sm:p-4 border border-green-200 dark:border-green-800 rounded-lg bg-background/50">
                      <div className="flex items-start gap-2 mb-2">
                        <span className="text-green-600 mt-1 flex-shrink-0">✓</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <p className="font-semibold text-sm sm:text-base">{rec.title}</p>
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${
                                rec.priority === 'high' 
                                  ? 'border-red-300 text-red-600 dark:border-red-800 dark:text-red-400' 
                                  : rec.priority === 'medium' 
                                  ? 'border-orange-300 text-orange-600 dark:border-orange-800 dark:text-orange-400' 
                                  : 'border-blue-300 text-blue-600 dark:border-blue-800 dark:text-blue-400'
                              }`}
                            >
                              {rec.priority} priority
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mb-2">{rec.category}</p>
                          <p className="text-xs sm:text-sm mb-2">{rec.description}</p>
                          <p className="text-xs sm:text-sm text-green-700 dark:text-green-400">
                            <span className="font-medium">Expected Impact: </span>
                            {rec.expectedImpact}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
