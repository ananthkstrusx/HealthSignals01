
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Clock, Activity } from 'lucide-react';
import { useLiverRiskHistory } from '@/hooks/useLiverRiskHistory';
import { format } from 'date-fns';

export function LiverRiskHistory() {
  const { getRecentEntries, isLoading } = useLiverRiskHistory();
  const recentEntries = getRecentEntries(3);

  const getRiskLevelColor = (level?: string) => {
    switch (level?.toLowerCase()) {
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      case 'moderate': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'very_high': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatRiskLevel = (level?: string) => {
    if (!level) return 'Unknown';
    return level.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-yellow-500" />
            Liver Risk History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Activity className="h-8 w-8 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (recentEntries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-yellow-500" />
            Liver Risk History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-2">No liver risk assessments yet</p>
            <p className="text-sm text-muted-foreground">
              Generate your first assessment using the "Generate Assessment" button above
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-yellow-500" />
          Recent Liver Risk Assessments
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {recentEntries.map((entry, index) => (
          <div key={entry.id} className="border rounded-lg p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-primary">
                    {Math.round(entry.risk_score)}%
                  </span>
                  <Badge 
                    variant="outline" 
                    className={getRiskLevelColor(entry.risk_level)}
                  >
                    {formatRiskLevel(entry.risk_level)}
                  </Badge>
                  {index === 0 && (
                    <Badge variant="secondary" className="text-xs">Latest</Badge>
                  )}
                </div>
                <div className="text-sm text-muted-foreground">
                  {format(new Date(entry.assessment_date), 'MMM d, yyyy HH:mm')}
                </div>
              </div>
              {entry.confidence_score && (
                <div className="text-right">
                  <div className="text-sm text-muted-foreground">Confidence</div>
                  <div className="font-medium">{Math.round(entry.confidence_score)}%</div>
                </div>
              )}
            </div>

            {entry.recommendations && entry.recommendations.length > 0 && (
              <div className="space-y-2">
                <h5 className="font-medium text-sm">Key Recommendations:</h5>
                <div className="space-y-1">
                  {entry.recommendations.slice(0, 2).map((rec, idx) => (
                    <div key={idx} className="text-xs text-muted-foreground p-2 bg-gray-50 rounded">
                      • {rec.length > 100 ? `${rec.substring(0, 100)}...` : rec}
                    </div>
                  ))}
                  {entry.recommendations.length > 2 && (
                    <div className="text-xs text-muted-foreground text-center">
                      +{entry.recommendations.length - 2} more recommendations
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs border-t pt-3">
              {entry.alt && (
                <div>
                  <span className="text-muted-foreground">ALT:</span>
                  <span className="ml-1 font-medium">{entry.alt}</span>
                </div>
              )}
              {entry.ast && (
                <div>
                  <span className="text-muted-foreground">AST:</span>
                  <span className="ml-1 font-medium">{entry.ast}</span>
                </div>
              )}
              {entry.total_bilirubin && (
                <div>
                  <span className="text-muted-foreground">Bilirubin:</span>
                  <span className="ml-1 font-medium">{entry.total_bilirubin}</span>
                </div>
              )}
              {entry.albumin && (
                <div>
                  <span className="text-muted-foreground">Albumin:</span>
                  <span className="ml-1 font-medium">{entry.albumin}</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {recentEntries.length >= 3 && (
          <div className="text-center text-sm text-muted-foreground">
            Showing recent 3 assessments
          </div>
        )}
      </CardContent>
    </Card>
  );
}
