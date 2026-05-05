/**
 * Real-time VF-SQI Quality Indicator
 * Displays signal quality during scan with color-coded badges
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Signal, Activity, Eye } from 'lucide-react';
import type { VFSQIResult } from '@/services/vitalfusion/sqi/vfSqiEngine';

interface VFSQIQualityIndicatorProps {
  vfsqi: VFSQIResult | null;
  className?: string;
}

export const VFSQIQualityIndicator: React.FC<VFSQIQualityIndicatorProps> = ({ vfsqi, className }) => {
  if (!vfsqi) {
    return null;
  }

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case 'high':
        return 'bg-green-500 text-white';
      case 'medium':
        return 'bg-yellow-500 text-white';
      case 'low':
        return 'bg-red-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-green-600';
    if (score >= 45) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <Card className={className}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Signal className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Signal Quality</span>
          </div>
          <Badge className={getQualityColor(vfsqi.quality)}>
            {vfsqi.quality.toUpperCase()}
          </Badge>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold ${getScoreColor(vfsqi.vfsqi)}">
            {vfsqi.vfsqi}
          </span>
          <span className="text-sm text-muted-foreground">/ 100</span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <Activity className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">SpectraSense</span>
            </div>
            <div className="text-sm font-medium">
              SNR: {Math.round(vfsqi.rppg.snr)}
            </div>
            <div className="text-xs text-muted-foreground">
              Motion: {Math.round(vfsqi.rppg.motion)}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <Eye className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Facial</span>
            </div>
            <div className="text-sm font-medium">
              Light: {Math.round(vfsqi.facial.illumination)}
            </div>
            <div className="text-xs text-muted-foreground">
              Stability: {Math.round(vfsqi.facial.roi_stability)}
            </div>
          </div>
        </div>

        {vfsqi.quality === 'low' && (
          <div className="pt-2 border-t">
            <p className="text-xs text-red-600">
              ⚠️ Low quality detected. Please improve lighting and reduce movement.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
