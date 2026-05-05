import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Clock, RefreshCw, Shield } from 'lucide-react';
import { RhythmAlignmentScore, CircadianSignatureVector } from '@/types/circadian';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { CircadianService, RAICalculator } from '@/services/circadianRhythmService';
import { AIIndicatorBadge, AIDisclaimerBanner } from '@/components/ai';

interface RAIScoreDisplayProps {
  raiScore: RhythmAlignmentScore | null;
  csvData: CircadianSignatureVector | null;
}

const RAIScoreDisplay: React.FC<RAIScoreDisplayProps> = ({ raiScore, csvData }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isRecalculating, setIsRecalculating] = useState(false);

  const handleRecalculate = async () => {
    if (!csvData || !user?.id) {
      toast({
        title: "Cannot Recalculate",
        description: "Missing CSV data or user information.",
        variant: "destructive"
      });
      return;
    }
    
    setIsRecalculating(true);
    try {
      console.log('🔄 Manually recalculating RAI from CSV data...');
      const raiResult = await RAICalculator.calculateRAI(user.id, csvData);
      if (raiResult) {
        await CircadianService.saveRAIScore(raiResult);
        toast({
          title: "RAI Recalculated",
          description: "Your rhythm alignment score has been updated."
        });
      }
    } catch (error) {
      console.error('❌ RAI recalculation failed:', error);
      toast({
        title: "Recalculation Failed",
        description: "Failed to recalculate RAI score.",
        variant: "destructive"
      });
    } finally {
      setIsRecalculating(false);
    }
  };

  if (!raiScore) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Rhythm Alignment Index</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              No RAI data available. Complete multiple biomarker scans over several days to generate your rhythm alignment score.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBackground = (score: number) => {
    if (score >= 0.8) return 'bg-green-50';
    if (score >= 0.6) return 'bg-yellow-50';
    return 'bg-red-50';
  };

  const getScoreBadge = (score: number) => {
    if (score >= 0.8) return { text: 'Synchronized', variant: 'default' as const };
    if (score >= 0.6) return { text: 'Moderate Alignment', variant: 'secondary' as const };
    return { text: 'Disrupted', variant: 'destructive' as const };
  };

  const scoreBadge = getScoreBadge(raiScore.rai_score);
  const lastUpdated = raiScore.assessment_date || raiScore.created_at;

  return (
    <div className="space-y-6">
      {/* Main RAI Score Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <span>Rhythm Alignment Index</span>
              <AIIndicatorBadge />
              <Badge variant={scoreBadge.variant}>{scoreBadge.text}</Badge>
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRecalculate}
              disabled={isRecalculating || !csvData}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isRecalculating ? 'animate-spin' : ''}`} />
              Recalculate
            </Button>
          </div>
          {lastUpdated && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
              <Clock className="h-3 w-3" />
              <span>Last updated: {format(new Date(lastUpdated), 'PPp')}</span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className={`rounded-lg p-6 ${getScoreBackground(raiScore.rai_score)}`}>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mb-2">
                  <Shield className="h-3 w-3 text-primary/70" />
                  Estimated RAI Score (AI Indicator)
                </div>
                <div className={`text-4xl font-bold ${getScoreColor(raiScore.rai_score)}`}>
                  {(raiScore.rai_score * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-gray-600 mt-2">
                  Your circadian rhythm alignment score
                </div>
              </div>
            </div>
            <AIDisclaimerBanner compact />
            
            <Progress value={raiScore.rai_score * 100} className="h-3" />
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Confidence:</span> {(raiScore.confidence_score * 100).toFixed(1)}%
              </div>
              <div>
                <span className="font-medium">Chronotype:</span> {raiScore.chronotype_class}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* RAI Drift Alert */}
      {raiScore.rai_drift > 0.3 && (
        <Alert variant="destructive">
          <TrendingDown className="h-4 w-4" />
          <AlertDescription>
            <strong>High RAI Drift Detected:</strong> Your rhythm has shifted significantly (drift: {(raiScore.rai_drift * 100).toFixed(1)}%). 
            Consider maintaining consistent sleep and wake times.
          </AlertDescription>
        </Alert>
      )}

      {/* Component Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>RAI Component Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Cosine Similarity</span>
                <span className="text-sm">{(raiScore.cosine_similarity * 100).toFixed(1)}%</span>
              </div>
              <Progress value={raiScore.cosine_similarity * 100} className="h-2" />
              <div className="text-xs text-gray-600">
                How well your rhythm matches your chronotype template
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Time Sparsity</span>
                <span className="text-sm">{(raiScore.time_sparsity * 100).toFixed(1)}%</span>
              </div>
              <Progress value={raiScore.time_sparsity * 100} className="h-2" />
              <div className="text-xs text-gray-600">
                Consistency of your session timing patterns
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Behavioral Weighting</span>
                <span className="text-sm">{(raiScore.behavioral_weighting * 100).toFixed(1)}%</span>
              </div>
              <Progress value={raiScore.behavioral_weighting * 100} className="h-2" />
              <div className="text-xs text-gray-600">
                Impact of lifestyle factors on your rhythm
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>Recommendations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {raiScore.rai_score >= 0.8 ? (
              <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <div className="font-medium text-green-800">Excellent Rhythm Alignment</div>
                  <div className="text-sm text-green-700">
                    Your circadian rhythm is well-synchronized. Continue your current sleep and activity patterns.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {raiScore.rai_score < 0.6 && (
                  <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                    <TrendingUp className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-blue-800">Improve Sleep Consistency</div>
                      <div className="text-sm text-blue-700">
                        Try to maintain the same bedtime and wake time every day, even on weekends.
                      </div>
                    </div>
                  </div>
                )}
                
                {raiScore.time_sparsity < 0.5 && (
                  <div className="flex items-start gap-3 p-3 bg-purple-50 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-purple-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-purple-800">Irregular Session Timing</div>
                      <div className="text-sm text-purple-700">
                        Try to take biomarker scans at consistent times, especially in the morning and evening.
                      </div>
                    </div>
                  </div>
                )}
                
                {raiScore.behavioral_weighting < 0.4 && (
                  <div className="flex items-start gap-3 p-3 bg-orange-50 rounded-lg">
                    <TrendingUp className="h-5 w-5 text-orange-600 mt-0.5" />
                    <div>
                      <div className="font-medium text-orange-800">Optimize Light Exposure</div>
                      <div className="text-sm text-orange-700">
                        Get bright light exposure in the morning and avoid screens before bedtime.
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RAIScoreDisplay;
