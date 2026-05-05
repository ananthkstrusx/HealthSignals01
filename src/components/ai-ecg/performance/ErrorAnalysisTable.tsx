import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { XCircle, CheckCircle, AlertTriangle } from 'lucide-react';

interface ErrorCase {
  id: string;
  sampleId: string;
  errorType: 'false_positive' | 'false_negative';
  condition: string;
  predictedScore: number;
  thresholdUsed: number;
  primaryCause: string;
  topFeatures: Array<{ feature: string; value: number; importance: number }>;
  recommendedAction: string;
  mitigationDetails: string;
  patientAge?: number;
  patientSex?: string;
  deviceModel?: string;
  siteId?: string;
}

interface ErrorAnalysisTableProps {
  errors: ErrorCase[];
  onReview?: (errorId: string) => void;
}

export const ErrorAnalysisTable: React.FC<ErrorAnalysisTableProps> = ({ errors, onReview }) => {
  const [filter, setFilter] = React.useState<'all' | 'false_positive' | 'false_negative'>('all');

  const filteredErrors = errors.filter(e => filter === 'all' || e.errorType === filter);

  const getErrorIcon = (errorType: string) => {
    return errorType === 'false_positive' 
      ? <XCircle className="h-4 w-4 text-red-500" />
      : <AlertTriangle className="h-4 w-4 text-amber-500" />;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Error Analysis</CardTitle>
        <CardDescription>
          Detailed analysis of false positives and false negatives with attribution
        </CardDescription>
        <div className="flex gap-2 mt-4">
          <Badge 
            variant={filter === 'all' ? 'default' : 'outline'} 
            className="cursor-pointer"
            onClick={() => setFilter('all')}
          >
            All ({errors.length})
          </Badge>
          <Badge 
            variant={filter === 'false_positive' ? 'default' : 'outline'} 
            className="cursor-pointer"
            onClick={() => setFilter('false_positive')}
          >
            False Positives ({errors.filter(e => e.errorType === 'false_positive').length})
          </Badge>
          <Badge 
            variant={filter === 'false_negative' ? 'default' : 'outline'} 
            className="cursor-pointer"
            onClick={() => setFilter('false_negative')}
          >
            False Negatives ({errors.filter(e => e.errorType === 'false_negative').length})
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {filteredErrors.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-500" />
              <p>No errors to display</p>
            </div>
          ) : (
            filteredErrors.map((error) => (
              <div key={error.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {getErrorIcon(error.errorType)}
                    <div>
                      <div className="font-semibold">{error.condition}</div>
                      <div className="text-sm text-muted-foreground">
                        Sample: {error.sampleId}
                      </div>
                    </div>
                  </div>
                  <Badge variant={error.errorType === 'false_positive' ? 'destructive' : 'secondary'}>
                    {error.errorType === 'false_positive' ? 'FP' : 'FN'}
                  </Badge>
                </div>

                {/* Prediction Details */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Predicted Score:</span>
                    <span className="ml-2 font-medium">{error.predictedScore.toFixed(3)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Threshold:</span>
                    <span className="ml-2 font-medium">{error.thresholdUsed.toFixed(3)}</span>
                  </div>
                </div>

                {/* Primary Cause */}
                <div className="p-2 bg-muted rounded text-sm">
                  <strong>Primary Cause:</strong> {error.primaryCause}
                </div>

                {/* Top Contributing Features */}
                {error.topFeatures.length > 0 && (
                  <div>
                    <div className="text-sm font-medium mb-2">Top Contributing Features:</div>
                    <div className="space-y-1">
                      {error.topFeatures.slice(0, 3).map((feature, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span>{feature.feature}</span>
                          <span className="text-muted-foreground">
                            Value: {feature.value.toFixed(2)} • Importance: {(feature.importance * 100).toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommended Action */}
                <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                  <div className="font-medium text-sm text-blue-900 mb-1">
                    Recommended Action: {error.recommendedAction}
                  </div>
                  <div className="text-sm text-blue-800">{error.mitigationDetails}</div>
                </div>

                {/* Demographics */}
                {(error.patientAge || error.patientSex || error.deviceModel || error.siteId) && (
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    {error.patientAge && <span>Age: {error.patientAge}</span>}
                    {error.patientSex && <span>Sex: {error.patientSex}</span>}
                    {error.deviceModel && <span>Device: {error.deviceModel}</span>}
                    {error.siteId && <span>Site: {error.siteId}</span>}
                  </div>
                )}

                {/* Actions */}
                <div className="flex justify-end">
                  <Button size="sm" variant="outline" onClick={() => onReview?.(error.id)}>
                    Mark Reviewed
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};