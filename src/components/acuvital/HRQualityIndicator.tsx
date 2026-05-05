/**
 * Real-Time HR Quality Indicator
 * Shows FFT confidence, harmonic resolution status, and helps debug HR accuracy
 */

import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  Waves,
  Lock,
  Unlock,
  TrendingUp,
  Zap
} from 'lucide-react';
import { getLastResolutionResult } from '@/services/acuvital/hrCorrection/fftAnalyzer';
import { getHRLockStatus } from '@/services/acuvital/hrAuthorityLock';
import type { FundamentalFrequencyResult } from '@/services/acuvital/hrCorrection/fundamentalFrequencyResolver';
import { cn } from '@/lib/utils';

interface HRQualityIndicatorProps {
  currentHR?: number;
  signalQuality?: number;
  isScanning?: boolean;
  compact?: boolean;
  className?: string;
}

export const HRQualityIndicator: React.FC<HRQualityIndicatorProps> = ({
  currentHR,
  signalQuality = 0,
  isScanning = false,
  compact = false,
  className
}) => {
  const [resolutionResult, setResolutionResult] = useState<FundamentalFrequencyResult | null>(null);
  const [lockStatus, setLockStatus] = useState<ReturnType<typeof getHRLockStatus> | null>(null);

  // Poll for resolution result updates while scanning
  useEffect(() => {
    if (!isScanning) return;

    const interval = setInterval(() => {
      const result = getLastResolutionResult();
      setResolutionResult(result);
      
      const lock = getHRLockStatus();
      setLockStatus(lock);
    }, 500);

    return () => clearInterval(interval);
  }, [isScanning]);

  // Get confidence color
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-500';
    if (confidence >= 0.6) return 'text-yellow-500';
    if (confidence >= 0.4) return 'text-orange-500';
    return 'text-red-500';
  };

  const getConfidenceBg = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-500/10 border-green-500/30';
    if (confidence >= 0.6) return 'bg-yellow-500/10 border-yellow-500/30';
    if (confidence >= 0.4) return 'bg-orange-500/10 border-orange-500/30';
    return 'bg-red-500/10 border-red-500/30';
  };

  // Get resolution method display
  const getResolutionMethodInfo = (method: FundamentalFrequencyResult['resolution_method']) => {
    switch (method) {
      case 'original':
        return { label: 'Direct FFT', icon: Waves, color: 'text-green-500', description: 'Raw FFT peak used' };
      case 'fundamental':
        return { label: 'Fundamental', icon: Activity, color: 'text-blue-500', description: 'F1 peak selected' };
      case 'harmonic_2x':
        return { label: 'Harmonic 2×', icon: TrendingUp, color: 'text-orange-500', description: 'Doubled frequency applied' };
      case 'harmonic_1.5x':
        return { label: 'Harmonic 1.5×', icon: TrendingUp, color: 'text-yellow-500', description: '1.5× frequency applied' };
      case 'secondary_peak':
        return { label: 'Secondary Peak', icon: Zap, color: 'text-purple-500', description: 'F2 peak selected' };
      default:
        return { label: 'Unknown', icon: AlertTriangle, color: 'text-muted-foreground', description: 'Unknown method' };
    }
  };

  const confidence = resolutionResult?.hr_confidence ?? signalQuality;
  const methodInfo = resolutionResult ? getResolutionMethodInfo(resolutionResult.resolution_method) : null;
  const isLocked = lockStatus?.isLocked ?? false;
  const antiCollapseActive = resolutionResult?.anti_collapse_triggered ?? false;
  const calibrationAligned = resolutionResult?.calibration_aligned ?? true;
  const calibrationSource = resolutionResult?.calibration_source ?? 'population';
  const healthAnomalyFlag = resolutionResult?.health_anomaly_flag ?? false;
  const baselineDeviation = resolutionResult?.baseline_deviation_percent ?? 0;

  if (!isScanning && !resolutionResult) {
    return null;
  }

  // Compact mode - just badges
  if (compact) {
    return (
      <div className={cn("flex flex-wrap gap-1.5", className)}>
        {/* Confidence Badge */}
        <Badge 
          variant="outline" 
          className={cn("text-xs", getConfidenceBg(confidence))}
        >
          <Activity className={cn("h-3 w-3 mr-1", getConfidenceColor(confidence))} />
          FFT: {(confidence * 100).toFixed(0)}%
        </Badge>

        {/* Method Badge */}
        {methodInfo && (
          <Badge variant="outline" className="text-xs">
            <methodInfo.icon className={cn("h-3 w-3 mr-1", methodInfo.color)} />
            {methodInfo.label}
          </Badge>
        )}

        {/* Lock Status */}
        {isLocked && (
          <Badge variant="outline" className="text-xs bg-green-500/10 border-green-500/30">
            <Lock className="h-3 w-3 mr-1 text-green-500" />
            Locked
          </Badge>
        )}

        {/* Anti-Collapse Warning */}
        {antiCollapseActive && (
          <Badge variant="outline" className="text-xs bg-orange-500/10 border-orange-500/30">
            <AlertTriangle className="h-3 w-3 mr-1 text-orange-500" />
            Anti-Collapse
          </Badge>
        )}

        {/* Health Anomaly Flag */}
        {healthAnomalyFlag && (
          <Badge variant="outline" className="text-xs bg-red-500/10 border-red-500/30">
            <AlertTriangle className="h-3 w-3 mr-1 text-red-500" />
            Deviation Alert
          </Badge>
        )}

        {/* Calibration Source */}
        {calibrationSource === 'personal' && (
          <Badge variant="outline" className="text-xs bg-blue-500/10 border-blue-500/30">
            Personal Baseline
          </Badge>
        )}
      </div>
    );
  }

  // Full mode - detailed card
  return (
    <Card className={cn("border", getConfidenceBg(confidence), className)}>
      <CardContent className="p-3 space-y-2">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className={cn("h-4 w-4", getConfidenceColor(confidence))} />
            <span className="text-sm font-medium">HR Quality</span>
          </div>
          {isLocked ? (
            <Badge variant="outline" className="text-xs bg-green-500/10 border-green-500/30">
              <Lock className="h-3 w-3 mr-1 text-green-500" />
              Locked
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs">
              <Unlock className="h-3 w-3 mr-1" />
              Unlocked
            </Badge>
          )}
        </div>

        {/* Current HR & Confidence */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-background/50 rounded p-2">
            <div className="text-muted-foreground">Current HR</div>
            <div className="text-lg font-bold">
              {currentHR ?? resolutionResult?.hr_rppg_final ?? '--'} 
              <span className="text-xs font-normal text-muted-foreground ml-1">bpm</span>
            </div>
          </div>
          <div className="bg-background/50 rounded p-2">
            <div className="text-muted-foreground">FFT Confidence</div>
            <div className={cn("text-lg font-bold", getConfidenceColor(confidence))}>
              {(confidence * 100).toFixed(0)}%
            </div>
          </div>
        </div>

        {/* Resolution Method */}
        {methodInfo && (
          <div className="flex items-center gap-2 text-xs bg-background/50 rounded p-2">
            <methodInfo.icon className={cn("h-4 w-4", methodInfo.color)} />
            <div>
              <span className="font-medium">{methodInfo.label}</span>
              <span className="text-muted-foreground ml-2">{methodInfo.description}</span>
            </div>
          </div>
        )}

        {/* Warnings */}
        {antiCollapseActive && (
          <div className="flex items-center gap-2 text-xs bg-orange-500/10 rounded p-2 border border-orange-500/30">
            <AlertTriangle className="h-4 w-4 text-orange-500" />
            <div>
              <span className="font-medium text-orange-500">Anti-Collapse Active</span>
              <span className="text-muted-foreground ml-2">
                Harmonic resolution applied due to suspected sub-harmonic
              </span>
            </div>
          </div>
        )}

        {/* Candidates evaluated */}
        {resolutionResult && resolutionResult.candidates_evaluated.length > 0 && (
          <div className="text-xs">
            <div className="text-muted-foreground mb-1">Candidates Evaluated:</div>
            <div className="flex flex-wrap gap-1">
              {resolutionResult.candidates_evaluated.slice(0, 4).map((candidate, idx) => (
                <Badge 
                  key={idx} 
                  variant="outline" 
                  className={cn(
                    "text-xs",
                    candidate.hr_bpm === resolutionResult.hr_rppg_final 
                      ? "bg-primary/10 border-primary" 
                      : ""
                  )}
                >
                  {candidate.source}: {candidate.hr_bpm.toFixed(0)} bpm
                  <span className="ml-1 text-muted-foreground">
                    ({(candidate.composite_score * 100).toFixed(0)}%)
                  </span>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Measurement Confidence Bar (FFT signal confidence, NOT signal quality) */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Measurement Confidence</span>
            <span className={getConfidenceColor(signalQuality)}>
              {(signalQuality * 100).toFixed(0)}%
            </span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div 
              className={cn(
                "h-full rounded-full transition-all duration-300",
                signalQuality >= 0.8 ? "bg-green-500" :
                signalQuality >= 0.6 ? "bg-yellow-500" :
                signalQuality >= 0.4 ? "bg-orange-500" : "bg-red-500"
              )}
              style={{ width: `${signalQuality * 100}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default HRQualityIndicator;
