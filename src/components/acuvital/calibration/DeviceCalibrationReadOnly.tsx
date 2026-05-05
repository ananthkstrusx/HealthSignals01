/**
 * DeviceCalibrationReadOnly
 * 
 * Read-only view of device calibration status with quality metrics
 * and progress bar. No user input - purely informational.
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Camera, 
  Check, 
  X,
  Smartphone,
  Sun,
  Focus,
  Gauge,
  Zap,
  Info
} from 'lucide-react';

interface DeviceMetric {
  name: string;
  value: number;
  target: number;
  unit: string;
  icon: React.ElementType;
  status: 'good' | 'fair' | 'poor';
}

export function DeviceCalibrationReadOnly() {
  // Simulated device metrics - in production, these would come from device calibration service
  const deviceMetrics: DeviceMetric[] = useMemo(() => [
    {
      name: 'Camera Quality',
      value: 85,
      target: 100,
      unit: '%',
      icon: Camera,
      status: 'good' as const
    },
    {
      name: 'Frame Rate',
      value: 28,
      target: 30,
      unit: 'fps',
      icon: Gauge,
      status: 'good' as const
    },
    {
      name: 'Lighting Score',
      value: 72,
      target: 100,
      unit: '%',
      icon: Sun,
      status: 'fair' as const
    },
    {
      name: 'Focus Stability',
      value: 90,
      target: 100,
      unit: '%',
      icon: Focus,
      status: 'good' as const
    },
    {
      name: 'Sensor Response',
      value: 88,
      target: 100,
      unit: '%',
      icon: Zap,
      status: 'good' as const
    }
  ], []);

  // Calculate overall calibration progress
  const overallProgress = useMemo(() => {
    const total = deviceMetrics.reduce((sum, m) => sum + (m.value / m.target) * 100, 0);
    return Math.round(total / deviceMetrics.length);
  }, [deviceMetrics]);

  const getStatusColor = (status: 'good' | 'fair' | 'poor') => {
    switch (status) {
      case 'good': return 'text-green-600 bg-green-100 border-green-300';
      case 'fair': return 'text-amber-600 bg-amber-100 border-amber-300';
      case 'poor': return 'text-red-600 bg-red-100 border-red-300';
    }
  };

  const getStatusLabel = (status: 'good' | 'fair' | 'poor') => {
    switch (status) {
      case 'good': return 'Optimal';
      case 'fair': return 'Acceptable';
      case 'poor': return 'Needs Improvement';
    }
  };

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-united-gold/20">
              <Camera className="h-5 w-5 text-united-gold" />
            </div>
            <div>
              <CardTitle className="text-lg text-united-navy">Device Calibration</CardTitle>
              <CardDescription className="text-xs">
                Camera and sensor quality metrics (read-only)
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="bg-muted text-muted-foreground border-muted">
            <Smartphone className="h-3 w-3 mr-1" />
            Auto-Detected
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Overall Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-united-navy">Overall Device Quality</span>
            <span className="text-united-gold font-bold">{overallProgress}%</span>
          </div>
          <Progress 
            value={overallProgress} 
            className="h-3 bg-united-blue-muted/30"
          />
          <p className="text-xs text-muted-foreground">
            Device metrics are automatically measured during scans
          </p>
        </div>

        {/* Individual Metrics */}
        <div className="grid gap-2">
          {deviceMetrics.map((metric) => {
            const Icon = metric.icon;
            const progressPercent = (metric.value / metric.target) * 100;
            
            return (
              <div 
                key={metric.name}
                className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/30 border border-muted"
              >
                <Icon className="h-4 w-4 text-united-gold flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-united-navy">{metric.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {metric.value}{metric.unit} / {metric.target}{metric.unit}
                    </span>
                  </div>
                  <Progress 
                    value={progressPercent} 
                    className="h-1.5 bg-muted"
                  />
                </div>
                <Badge 
                  variant="outline" 
                  className={`text-[10px] px-1.5 py-0.5 ${getStatusColor(metric.status)}`}
                >
                  {getStatusLabel(metric.status)}
                </Badge>
              </div>
            );
          })}
        </div>

        {/* Info Note */}
        <div className="flex items-start gap-2 p-2 rounded-lg bg-united-blue-muted/20 border border-united-blue-light/30">
          <Info className="h-4 w-4 text-united-navy mt-0.5 flex-shrink-0" />
          <p className="text-xs text-muted-foreground">
            Device calibration happens automatically. For best results, ensure good lighting 
            and hold your device steady during scans.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default DeviceCalibrationReadOnly;
