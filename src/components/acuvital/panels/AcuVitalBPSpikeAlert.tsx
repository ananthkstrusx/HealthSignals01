/**
 * AcuVital BP Spike Alert Component
 * 
 * Shows a warning when blood pressure is elevated above the user's calibrated baseline.
 * Critical for medicated hypertensive patients who need spike detection.
 */

import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, TrendingUp, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AcuVitalBPSpikeAlertProps {
  systolic: number;
  diastolic: number;
  sysAnchor?: number;
  diaAnchor?: number;
  isCalibrated: boolean;
  className?: string;
}

export function AcuVitalBPSpikeAlert({
  systolic,
  diastolic,
  sysAnchor,
  diaAnchor,
  isCalibrated,
  className,
}: AcuVitalBPSpikeAlertProps) {
  // Skip if no valid readings
  if (systolic <= 0 || diastolic <= 0) return null;

  // Calculate deviation from anchor (for calibrated users)
  const sysDeviation = sysAnchor && sysAnchor > 0 
    ? ((systolic - sysAnchor) / sysAnchor) * 100 
    : 0;
  const diaDeviation = diaAnchor && diaAnchor > 0 
    ? ((diastolic - diaAnchor) / diaAnchor) * 100 
    : 0;

  // Determine alert conditions
  const isSpike = sysDeviation > 15 || diaDeviation > 15; // >15% above baseline
  const isElevated = systolic >= 140 || diastolic >= 90; // Stage 1 hypertension
  const isStage2 = systolic >= 160 || diastolic >= 100; // Stage 2 hypertension
  const isUrgent = systolic >= 180 || diastolic >= 120; // Hypertensive urgency

  // Don't show alert if readings are normal
  if (!isSpike && !isElevated) return null;

  // Determine alert severity
  const severity = isUrgent ? 'urgent' : isStage2 ? 'stage2' : isSpike ? 'spike' : 'elevated';

  const alertConfig = {
    urgent: {
      variant: 'destructive' as const,
      icon: AlertTriangle,
      iconClass: 'text-red-600 animate-pulse',
      title: '⚠️ Hypertensive Urgency Detected',
      bgClass: 'border-red-500 bg-red-50 dark:bg-red-950/30',
      recommendation: 'Contact your physician immediately. If you experience symptoms (headache, chest pain, vision changes), seek emergency care.',
    },
    stage2: {
      variant: 'destructive' as const,
      icon: TrendingUp,
      iconClass: 'text-red-500',
      title: 'Elevated Blood Pressure - Stage 2',
      bgClass: 'border-red-400 bg-red-50/80 dark:bg-red-950/20',
      recommendation: 'Consider checking with your physician. Recheck in 15-30 minutes in a calm environment.',
    },
    spike: {
      variant: 'default' as const,
      icon: TrendingUp,
      iconClass: 'text-amber-600',
      title: 'Blood Pressure Spike Above Baseline',
      bgClass: 'border-amber-400 bg-amber-50 dark:bg-amber-950/20',
      recommendation: isCalibrated 
        ? `Your reading is ${Math.round(sysDeviation)}% above your medicated baseline. Monitor and recheck in 15-30 minutes.`
        : 'Consider calibrating with your normal BP for personalized spike detection.',
    },
    elevated: {
      variant: 'default' as const,
      icon: Activity,
      iconClass: 'text-amber-500',
      title: 'Mildly Elevated Blood Pressure',
      bgClass: 'border-amber-300 bg-amber-50/70 dark:bg-amber-950/15',
      recommendation: 'Consider resting and rechecking. Stress, caffeine, or recent activity may cause temporary elevation.',
    },
  };

  const config = alertConfig[severity];
  const Icon = config.icon;

  return (
    <Alert 
      variant={config.variant} 
      className={cn(config.bgClass, 'mb-4', className)}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn('h-5 w-5 mt-0.5', config.iconClass)} />
        <div className="flex-1 space-y-2">
          <AlertTitle className="text-sm font-semibold">
            {config.title}
          </AlertTitle>
          <AlertDescription className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-lg">
                {Math.round(systolic)}/{Math.round(diastolic)}
              </span>
              <span className="text-sm text-muted-foreground">mmHg</span>
              
              {isCalibrated && sysAnchor && (
                <span className="text-xs text-muted-foreground ml-2">
                  (Baseline: {sysAnchor}/{diaAnchor || '--'})
                </span>
              )}
            </div>
            
            <p className="text-sm text-muted-foreground">
              {config.recommendation}
            </p>

            {!isCalibrated && isElevated && (
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                💡 Tip: Calibrate with your normal BP to enable personalized spike alerts for your medication regimen.
              </p>
            )}
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
}

export default AcuVitalBPSpikeAlert;
