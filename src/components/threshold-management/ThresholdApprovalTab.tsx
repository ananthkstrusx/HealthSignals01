
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Clock } from 'lucide-react';
import { usePendingThresholds } from '@/hooks/usePendingThresholds';

const ThresholdApprovalTab: React.FC = () => {
  const { pendingThresholds, loading, approveThreshold, rejectThreshold } = usePendingThresholds();

  if (loading) {
    return (
      <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
        <CardContent className="text-center py-8 text-united-navy">
          Loading pending approvals...
        </CardContent>
      </Card>
    );
  }

  if (pendingThresholds.length === 0) {
    return (
      <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
        <CardContent className="text-center py-8 text-muted-foreground">
          <Clock className="h-12 w-12 mx-auto mb-4 text-united-navy" />
          <p className="text-united-navy font-medium">No pending threshold approvals.</p>
        </CardContent>
      </Card>
    );
  }

  const formatParameterName = (name: string) => {
    return name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatRange = (min: number | null, max: number | null, unit: string | null) => {
    const unitStr = unit ? ` ${unit}` : '';
    if (min !== null && max !== null) {
      return `${min} - ${max}${unitStr}`;
    } else if (min !== null) {
      return `≥ ${min}${unitStr}`;
    } else if (max !== null) {
      return `≤ ${max}${unitStr}`;
    }
    return 'No range set';
  };

  return (
    <div className="space-y-4">
      {pendingThresholds.map((threshold) => (
        <Card key={threshold.id} className="border-l-4 border-l-united-gold border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
          <CardHeader className="pb-3 bg-united-blue-muted/10 border-b border-united-blue-light/30">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg text-united-navy">
                {formatParameterName(threshold.parameter_name)}
              </CardTitle>
              <Badge className="bg-united-gold text-white">
                <Clock className="h-3 w-3 mr-1" />
                Pending Approval
              </Badge>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="capitalize">{threshold.parameter_type.replace('_', ' ')}</span>
              <span>Range: {formatRange(threshold.min_value, threshold.max_value, threshold.unit)}</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
              <div>
                <span className="font-medium">Age Range:</span>
                <div>
                  {threshold.age_range_min || threshold.age_range_max
                    ? `${threshold.age_range_min || 'Any'} - ${threshold.age_range_max || 'Any'} years`
                    : 'All ages'
                  }
                </div>
              </div>
              <div>
                <span className="font-medium">Gender:</span>
                <div className="capitalize">{threshold.gender}</div>
              </div>
              <div>
                <span className="font-medium">Created By:</span>
                <div>{threshold.created_by_email || 'Unknown'}</div>
              </div>
              <div>
                <span className="font-medium">Created:</span>
                <div>{new Date(threshold.created_at).toLocaleDateString()}</div>
              </div>
            </div>

            {threshold.diagnosis_codes && threshold.diagnosis_codes.length > 0 && (
              <div className="mb-4">
                <span className="font-medium text-sm">Diagnosis Codes:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {threshold.diagnosis_codes.map((code, index) => (
                    <Badge key={index} variant="outline" className="text-xs border-united-blue text-united-blue">
                      {code}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {threshold.notes && (
              <div className="mb-4">
                <span className="font-medium text-sm">Notes:</span>
                <p className="text-sm text-muted-foreground mt-1">{threshold.notes}</p>
              </div>
            )}

            <div className="flex gap-2">
              <Button 
                onClick={() => approveThreshold(threshold.id)}
                variant="default" 
                size="sm" 
                className="flex items-center gap-1 bg-united-gold hover:bg-united-gold/90 text-white"
              >
                <CheckCircle className="h-3 w-3" />
                Approve
              </Button>
              <Button 
                onClick={() => rejectThreshold(threshold.id)}
                variant="outline" 
                size="sm" 
                className="flex items-center gap-1 border-destructive text-destructive hover:bg-destructive hover:text-white"
              >
                <XCircle className="h-3 w-3" />
                Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default ThresholdApprovalTab;
