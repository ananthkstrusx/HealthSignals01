
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Sun, Moon, Activity, Heart, Lightbulb, AlertTriangle, CheckCircle } from 'lucide-react';
import { CircadianNudgingRecommendation, RhythmAlignmentScore } from '@/types/circadian';

interface CircadianNudgingProps {
  nudges: CircadianNudgingRecommendation[];
  raiScore: RhythmAlignmentScore | null;
}

const CircadianNudging: React.FC<CircadianNudgingProps> = ({ nudges, raiScore }) => {
  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'light_exposure': return <Sun className="h-4 w-4 text-yellow-500" />;
      case 'sleep_hygiene': return <Moon className="h-4 w-4 text-blue-500" />;
      case 'activity_timing': return <Activity className="h-4 w-4 text-green-500" />;
      case 'mood_support': return <Heart className="h-4 w-4 text-red-500" />;
      default: return <Lightbulb className="h-4 w-4 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: number) => {
    if (priority >= 8) return 'bg-red-100 text-red-800';
    if (priority >= 5) return 'bg-yellow-100 text-yellow-800';
    return 'bg-green-100 text-green-800';
  };

  const getPriorityText = (priority: number) => {
    if (priority >= 8) return 'high';
    if (priority >= 5) return 'medium';
    return 'low';
  };

  const getDefaultRecommendations = () => {
    const recommendations = [];
    
    if (raiScore && raiScore.rai_score < 0.6) {
      recommendations.push({
        type: 'sleep_hygiene',
        title: 'Improve Sleep Consistency',
        description: 'Maintain regular bedtime and wake times to strengthen your circadian rhythm.',
        priority: 8
      });
    }
    
    if (raiScore && raiScore.time_sparsity < 0.5) {
      recommendations.push({
        type: 'light_exposure',
        title: 'Morning Light Exposure',
        description: 'Get 15-20 minutes of bright light exposure within the first hour of waking.',
        priority: 5
      });
    }
    
    if (raiScore && raiScore.behavioral_weighting < 0.4) {
      recommendations.push({
        type: 'activity_timing',
        title: 'Optimize Activity Timing',
        description: 'Schedule exercise earlier in the day and avoid vigorous activity 3 hours before bedtime.',
        priority: 5
      });
    }
    
    return recommendations;
  };

  const defaultRecommendations = getDefaultRecommendations();
  const hasActiveNudges = nudges.length > 0;

  return (
    <div className="space-y-6">
      {/* RAI-Based Alert */}
      {raiScore && raiScore.rai_score < 0.4 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Circadian Disruption Detected:</strong> Your RAI score is {(raiScore.rai_score * 100).toFixed(1)}%. 
            Consider implementing the recommendations below to improve your rhythm alignment.
          </AlertDescription>
        </Alert>
      )}

      {raiScore && raiScore.rai_score >= 0.8 && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Excellent Rhythm Alignment:</strong> Your RAI score is {(raiScore.rai_score * 100).toFixed(1)}%. 
            Continue your current patterns to maintain optimal circadian health.
          </AlertDescription>
        </Alert>
      )}

      {/* Active Nudges */}
      {hasActiveNudges && (
        <Card>
          <CardHeader>
            <CardTitle>Active Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {nudges.map((nudge) => (
                <div key={nudge.id} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {getRecommendationIcon(nudge.recommendation_type)}
                      <div>
                        <div className="font-medium">{nudge.recommendation_type.replace('_', ' ')}</div>
                        <div className="text-sm text-gray-600">
                          Effectiveness: {(nudge.effectiveness_score * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                    <Badge className={getPriorityColor(nudge.priority)}>
                      {getPriorityText(nudge.priority)}
                    </Badge>
                  </div>
                  
                  <div className="text-sm mb-3">{nudge.description}</div>
                  
                  <div className="text-xs text-gray-500">
                    Category: {nudge.behavioral_category}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Default Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>Personalized Recommendations</CardTitle>
        </CardHeader>
        <CardContent>
          {defaultRecommendations.length > 0 ? (
            <div className="space-y-4">
              {defaultRecommendations.map((rec, index) => (
                <div key={index} className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {getRecommendationIcon(rec.type)}
                      <div>
                        <div className="font-medium">{rec.title}</div>
                        <div className="text-sm text-gray-600">
                          Based on your current RAI score
                        </div>
                      </div>
                    </div>
                    <Badge className={getPriorityColor(rec.priority)}>
                      {getPriorityText(rec.priority)}
                    </Badge>
                  </div>
                  
                  <div className="text-sm mb-3">{rec.description}</div>
                  
                  <Button variant="outline" size="sm">
                    Learn More
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-400" />
              <h3 className="text-lg font-medium mb-2">Great Job!</h3>
              <p className="text-sm">
                Your circadian rhythm is well-aligned. Keep up your current healthy patterns.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* General Tips */}
      <Card>
        <CardHeader>
          <CardTitle>General Circadian Health Tips</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
              <Sun className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <div className="font-medium text-blue-800">Morning Light</div>
                <div className="text-sm text-blue-700">
                  Get bright light exposure within the first hour of waking to reset your circadian clock.
                </div>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-3 bg-purple-50 rounded-lg">
              <Moon className="h-5 w-5 text-purple-600 mt-0.5" />
              <div>
                <div className="font-medium text-purple-800">Evening Wind-Down</div>
                <div className="text-sm text-purple-700">
                  Dim lights and avoid screens 1-2 hours before bedtime to prepare for sleep.
                </div>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
              <Activity className="h-5 w-5 text-green-600 mt-0.5" />
              <div>
                <div className="font-medium text-green-800">Regular Schedule</div>
                <div className="text-sm text-green-700">
                  Maintain consistent sleep and meal times, even on weekends, to support your rhythm.
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CircadianNudging;
