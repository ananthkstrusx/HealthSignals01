import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, TrendingUp, Zap, CheckCircle } from 'lucide-react';
import { useContinuousLearning } from '@/hooks/useContinuousLearning';

export const ContinuousLearningIndicator: React.FC = () => {
  const { activeCalibration, learningHistory, isLoading } = useContinuousLearning();

  if (isLoading) {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            <span className="text-sm text-blue-900">Loading continuous learning status...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Brain className="h-5 w-5 text-blue-600" />
          Continuous Learning Active
          {activeCalibration && (
            <Badge variant="default" className="ml-auto">
              <Zap className="h-3 w-3 mr-1" />
              Live
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          ML training improvements automatically enhance Forecura measurements
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Active Calibration Status */}
        {activeCalibration ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-green-700">
              <CheckCircle className="h-4 w-4" />
              <span className="font-medium">
                Active calibration applied: {new Date(activeCalibration.applied_at).toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-lg p-3 border">
                <div className="text-xs text-muted-foreground mb-1">Accuracy</div>
                <div className="text-lg font-bold text-blue-600">
                  {(activeCalibration.metrics?.accuracy * 100).toFixed(1)}%
                </div>
              </div>

              <div className="bg-white rounded-lg p-3 border">
                <div className="text-xs text-muted-foreground mb-1">Sensitivity</div>
                <div className="text-lg font-bold text-green-600">
                  {(activeCalibration.metrics?.sensitivity * 100).toFixed(1)}%
                </div>
              </div>
            </div>

            {activeCalibration.parameters && Object.keys(activeCalibration.parameters).length > 0 && (
              <div className="bg-white rounded-lg p-3 border">
                <div className="text-xs font-medium text-muted-foreground mb-2">
                  Calibrated Parameters
                </div>
                <div className="space-y-1">
                  {Object.entries(activeCalibration.parameters).map(([key, value]: [string, any]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-muted-foreground capitalize">
                        {key.replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-blue-600">{value.toFixed(3)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground text-center py-4">
            No active calibration. Complete ML training sessions to enable continuous learning.
          </div>
        )}

        {/* Recent Learning Events */}
        {learningHistory.length > 0 && (
          <div className="border-t pt-4">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium">Recent Learning Events</span>
              <Badge variant="outline" className="ml-auto text-xs">
                {learningHistory.length}
              </Badge>
            </div>
            <div className="space-y-2">
              {learningHistory.slice(0, 3).map((event, index) => (
                <div key={index} className="bg-white rounded p-2 border text-xs">
                  <div className="flex justify-between items-start">
                    <span className="text-muted-foreground">
                      {new Date(event.timestamp).toLocaleDateString()} at{' '}
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </span>
                    <Badge variant="secondary" className="text-xs">
                      {event.total_improvements} adjustments
                    </Badge>
                  </div>
                  {event.avg_improvement && (
                    <div className="mt-1 text-green-600">
                      +{event.avg_improvement.toFixed(2)}% avg improvement
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
