/**
 * PCL Dashboard Component
 * Displays Physiophotometric Correction Layer metrics and transparency
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, TrendingUp, Zap } from 'lucide-react';
import { CorrectionMetadata } from '@/services/forecura/physiophotometricCorrectionLayer';

interface PCLDashboardProps {
  metadata?: CorrectionMetadata;
}

export function PCLDashboard({ metadata }: PCLDashboardProps) {
  if (!metadata || metadata.appliedCorrections.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Forecura PCL
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            No corrections applied. Complete a scan to see PCL adjustments.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          Physiophotometric Correction Layer (PCL)
          <Badge variant="secondary">Forecura Proprietary</Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Advanced post-processing calibration for enhanced accuracy across all demographics
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Context Snapshot */}
        <div className="rounded-lg bg-muted/50 p-4">
          <h4 className="font-semibold mb-2 flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Context Profile
          </h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-muted-foreground">Fitzpatrick Type:</span>
              <span className="ml-2 font-medium">{metadata.contextSnapshot.fitzpatrickType}</span>
            </div>
            <div>
              <span className="text-muted-foreground">BMI:</span>
              <span className="ml-2 font-medium">{metadata.contextSnapshot.bmi?.toFixed(1)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Ethnicity:</span>
              <span className="ml-2 font-medium">{metadata.contextSnapshot.ethnicity}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Lighting Quality:</span>
              <span className="ml-2 font-medium">
                {((metadata.contextSnapshot.lightingQualityIndex || 0) * 100).toFixed(0)}%
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Motion Index:</span>
              <span className="ml-2 font-medium">
                {((metadata.contextSnapshot.motionIndex || 0) * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        </div>

        {/* Applied Corrections */}
        <div>
          <h4 className="font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Applied Corrections
          </h4>
          <div className="space-y-3">
            {metadata.appliedCorrections.map((correction, idx) => {
              const change = ((correction.adjustmentFactor - 1) * 100);
              const isIncrease = change > 0;
              
              return (
                <div key={idx} className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{correction.biomarker}</span>
                    <Badge variant={Math.abs(change) > 5 ? "default" : "secondary"}>
                      {isIncrease ? '+' : ''}{change.toFixed(1)}%
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Raw:</span>
                      <span className="ml-2">{correction.rawValue.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Corrected:</span>
                      <span className="ml-2 font-medium">{correction.correctedValue.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {correction.appliedFactors.map((factor, i) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        {factor}
                      </Badge>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Timestamp */}
        <div className="text-xs text-muted-foreground text-right">
          Applied: {new Date(metadata.timestamp).toLocaleString()}
        </div>
      </CardContent>
    </Card>
  );
}
