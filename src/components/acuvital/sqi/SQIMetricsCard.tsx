/**
 * SQI Metrics Card
 * Displays real-time VF-SQI with SpectraSense and Facial breakdowns
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Signal, Activity, Eye } from 'lucide-react';
import { useVFSQI } from '@/hooks/useVFSQI';

export const SQIMetricsCard: React.FC = () => {
  const { currentSQI } = useVFSQI();

  if (!currentSQI) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">No SQI data available. Run a scan to see metrics.</p>
        </CardContent>
      </Card>
    );
  }

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case 'high': return 'bg-green-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getQualityBadgeVariant = (quality: string) => {
    switch (quality) {
      case 'high': return 'default';
      case 'medium': return 'secondary';
      case 'low': return 'destructive';
      default: return 'outline';
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {/* Overall VF-SQI */}
      <Card className="col-span-full">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Signal className="h-5 w-5" />
              VitalFusion SQI
            </CardTitle>
            <Badge variant={getQualityBadgeVariant(currentSQI.quality)} className="text-sm">
              {currentSQI.quality.toUpperCase()}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold">{currentSQI.vfsqi}</span>
              <span className="text-sm text-muted-foreground">/100</span>
            </div>
            <Progress value={currentSQI.vfsqi} className="h-3" />
            <p className="text-xs text-muted-foreground mt-2">
              Formula: 55% Facial SQI + 45% SpectraSense SQI
            </p>
          </div>
        </CardContent>
      </Card>

      {/* SpectraSense Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Activity className="h-4 w-4" />
            SpectraSense Pipeline
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm">SNR</span>
              <span className="text-sm font-semibold">{currentSQI.rppg.snr.toFixed(1)}</span>
            </div>
            <Progress value={currentSQI.rppg.snr} className="h-2" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm">Pulse Strength</span>
              <span className="text-sm font-semibold">{currentSQI.rppg.pulse_strength.toFixed(1)}</span>
            </div>
            <Progress value={currentSQI.rppg.pulse_strength} className="h-2" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm">Motion (inverted)</span>
              <span className="text-sm font-semibold">{currentSQI.rppg.motion.toFixed(1)}</span>
            </div>
            <Progress value={currentSQI.rppg.motion} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Facial Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Eye className="h-4 w-4" />
            Facial Video Pipeline
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm">Illumination</span>
              <span className="text-sm font-semibold">{currentSQI.facial.illumination.toFixed(1)}</span>
            </div>
            <Progress value={currentSQI.facial.illumination} className="h-2" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm">ROI Stability</span>
              <span className="text-sm font-semibold">{currentSQI.facial.roi_stability.toFixed(1)}</span>
            </div>
            <Progress value={currentSQI.facial.roi_stability} className="h-2" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm">Texture Clarity</span>
              <span className="text-sm font-semibold">{currentSQI.facial.texture_clarity.toFixed(1)}</span>
            </div>
            <Progress value={currentSQI.facial.texture_clarity} className="h-2" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm">Perfusion Contrast</span>
              <span className="text-sm font-semibold">{currentSQI.facial.perfusion_contrast.toFixed(1)}</span>
            </div>
            <Progress value={currentSQI.facial.perfusion_contrast} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Quality Thresholds Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quality Thresholds</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span><strong>Low (&lt;45):</strong> Stop estimation</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <span><strong>Medium (45-70):</strong> High smoothing</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span><strong>High (&gt;70):</strong> Full precision</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
