import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Heart, Activity, TrendingUp, RefreshCw, Clock, Zap } from 'lucide-react';
import type { HRVAnalysisResult } from '@/services/hrv/forecuraHRVService';

interface HRVMetricsDisplayProps {
  analyses: any[];
  latestAnalysis: HRVAnalysisResult | null;
  onRefresh: () => void;
}

const HRVMetricsDisplay: React.FC<HRVMetricsDisplayProps> = ({
  analyses,
  latestAnalysis,
  onRefresh
}) => {
  // Show message that HRV analysis uses real biomarker scan data, not synthetic
  if (!latestAnalysis) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-lg font-semibold mb-2">HRV Analysis from Biomarker Scans</h3>
          <p className="text-muted-foreground mb-4">
            HRV metrics are calculated from real biomarker scan data, not synthetic values.
          </p>
          <p className="text-sm text-muted-foreground">
            Perform a biomarker scan on the "Live Scan" tab to see real HRV analysis.
          </p>
        </CardContent>
      </Card>
    );
  }

  const getStatusColor = (status: string | undefined | null) => {
    if (!status) return 'bg-blue-500';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('normal') || statusLower.includes('good')) {
      return 'bg-green-500';
    }
    if (statusLower.includes('reduced') || statusLower.includes('low')) {
      return 'bg-yellow-500';
    }
    return 'bg-blue-500';
  };

  const getStatusVariant = (status: string | undefined | null): "default" | "secondary" | "destructive" | "outline" => {
    if (!status) return 'outline';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('normal') || statusLower.includes('good')) {
      return 'default';
    }
    if (statusLower.includes('reduced') || statusLower.includes('low')) {
      return 'secondary';
    }
    return 'outline';
  };

  return (
    <div className="space-y-6">
      {/* Overall Status */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base font-medium">Latest HRV Analysis</CardTitle>
          <Button variant="outline" size="sm" onClick={onRefresh}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-primary" />
              <span className="font-medium">Overall Status</span>
            </div>
            <Badge variant={getStatusVariant(latestAnalysis.classification.overallStatus)}>
              {latestAnalysis.classification.overallStatus}
            </Badge>
          </div>
          
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Scan Date</span>
            <span>{new Date(latestAnalysis.scanDate).toLocaleString()}</span>
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Age Adjusted Percentile</span>
            <span>{latestAnalysis.classification.ageAdjustedPercentile || 'N/A'}%</span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Signal Quality</span>
              <span>{Math.round(latestAnalysis.signalQuality * 100)}%</span>
            </div>
            <Progress value={latestAnalysis.signalQuality * 100} className="h-2" />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Confidence Score</span>
              <span>{Math.round(latestAnalysis.confidenceScore * 100)}%</span>
            </div>
            <Progress value={latestAnalysis.confidenceScore * 100} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* SDNN Metric */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">SDNN</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{latestAnalysis.metrics.sdnn} ms</div>
            <p className="text-xs text-muted-foreground mt-1">
              Standard deviation of NN intervals
            </p>
            <Badge 
              variant={getStatusVariant(latestAnalysis.classification.sdnnStatus)}
              className="mt-2"
            >
              {latestAnalysis.classification.sdnnStatus || 'Unknown'}
            </Badge>
          </CardContent>
        </Card>

        {/* RMSSD Metric */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">RMSSD</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{latestAnalysis.metrics.rmssd} ms</div>
            <p className="text-xs text-muted-foreground mt-1">
              Root mean square of successive differences
            </p>
            <Badge 
              variant={getStatusVariant(latestAnalysis.classification.rmssdStatus)}
              className="mt-2"
            >
              {latestAnalysis.classification.rmssdStatus || 'Unknown'}
            </Badge>
          </CardContent>
        </Card>

        {/* pNN50 Metric */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">pNN50</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{latestAnalysis.metrics.pnn50}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              Percentage of adjacent NN intervals differing by &gt;50ms
            </p>
            <Badge variant="outline" className="mt-2">
              {latestAnalysis.metrics.pnn50 > 15 ? 'Normal' : 'Below Average'}
            </Badge>
          </CardContent>
        </Card>

        {/* LF/HF Ratio */}
        {latestAnalysis.metrics.lfHfRatio && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">LF/HF Ratio</CardTitle>
              <Zap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{latestAnalysis.metrics.lfHfRatio}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Autonomic balance indicator
              </p>
              <Badge 
                variant={getStatusVariant(latestAnalysis.classification.lfHfStatus)}
                className="mt-2"
              >
                {latestAnalysis.classification.lfHfStatus || 'Unknown'}
              </Badge>
            </CardContent>
          </Card>
        )}

        {/* Scan Duration */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{latestAnalysis.scanDuration}s</div>
            <p className="text-xs text-muted-foreground mt-1">
              Analysis duration
            </p>
            <Badge variant="outline" className="mt-2">
              {latestAnalysis.scanDuration >= 60 ? 'Optimal' : 'Short'}
            </Badge>
          </CardContent>
        </Card>

        {/* Sampling Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sampling Rate</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{latestAnalysis.samplingRate} Hz</div>
            <p className="text-xs text-muted-foreground mt-1">
              Data acquisition frequency
            </p>
            <Badge variant="outline" className="mt-2">
              {latestAnalysis.samplingRate >= 250 ? 'High Quality' : 'Standard'}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Clinical Recommendations */}
      {latestAnalysis.clinicalRecommendations && latestAnalysis.clinicalRecommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Clinical Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {latestAnalysis.clinicalRecommendations.map((recommendation, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="h-2 w-2 bg-primary rounded-full mt-2 flex-shrink-0" />
                  <p className="text-sm">{recommendation}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Analyses Summary */}
      {analyses.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Analyses ({analyses.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analyses.slice(0, 5).map((analysis, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="text-sm font-medium">
                      {new Date(analysis.scan_date).toLocaleDateString()}
                    </div>
                    <Badge variant="outline" className="text-xs">
                      SDNN: {analysis.sdnn}ms
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      RMSSD: {analysis.rmssd}ms
                    </Badge>
                  </div>
                  <Badge variant={getStatusVariant(analysis.overall_hrv_status)}>
                    {analysis.overall_hrv_status || 'Unknown'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default HRVMetricsDisplay;