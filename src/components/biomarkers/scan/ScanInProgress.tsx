import React, { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Square, CheckCircle, AlertCircle, Sun, Cloud, CloudOff, AlertTriangle } from 'lucide-react';
import { LuxIndicator } from '@/components/biomarkers/forecura/components/LuxIndicator';
import { HRQualityIndicator } from '@/components/acuvital/HRQualityIndicator';
import type { LuxQuality } from '@/utils/luxEstimation';
import { useMobileCapacitor } from '@/hooks/useMobileCapacitor';
import type { LightingQualityResult } from '@/services/forecura/lightingQualityAssessment';

interface ScanInProgressProps {
  scanStatus: 'scanning';
  progress: number;
  faceDetected?: boolean;
  faceCoverageValid?: boolean;
  liveOds?: { R: number[]; G: number[]; B: number[]; Y: number[] } | null;
  luxQuality?: LuxQuality | null;
  isMonitoring?: boolean;
  lightingQuality?: LightingQualityResult | null;
  elapsedSeconds?: number;
  recommendedDuration?: number;
  currentVitals: {
    heartRate: number;
    bloodPressure: { systolic: number; diastolic: number };
    respirationRate: number;
    spO2: number;
    temperature: number;
    hrv: number;
    sdnn?: number;
    rmssd?: number;
    lfhf?: number;
  };
  currentBiomarkers: {
    hemoglobin: number;
    hematocrit: number;
    bloodGlucose: number;
    totalCholesterol: number;
    hbA1c?: number;
    bilirubin?: number;
    hydration?: number;
  };
  currentRiskScores: {
    cardiac: number;
    cardiovascular: number;
    diabetes: number;
    stress: number;
    metabolic: number;
    overall: number;
  };
  confidenceScore: number;
  timeRemaining: number;
  onStop: () => void;
  onRetake: () => void;
  onSave: () => void;
  viewMode?: 'patient' | 'clinician' | 'admin';
}

export const ScanInProgress: React.FC<ScanInProgressProps> = ({
  scanStatus,
  progress,
  faceDetected = true,
  faceCoverageValid = true,
  liveOds,
  luxQuality,
  isMonitoring = false,
  lightingQuality,
  elapsedSeconds = 0,
  recommendedDuration = 60,
  currentVitals,
  currentBiomarkers,
  currentRiskScores,
  confidenceScore,
  timeRemaining,
  onStop,
  viewMode = 'patient'
}) => {
  const { triggerHaptic } = useMobileCapacitor();
  const lastMilestoneRef = useRef<number>(0);

  useEffect(() => {
    const currentMilestone = Math.floor(progress / 25) * 25;
    
    if (currentMilestone > lastMilestoneRef.current && currentMilestone > 0) {
      lastMilestoneRef.current = currentMilestone;
      
      if (currentMilestone === 100) {
        triggerHaptic('heavy');
      } else if (currentMilestone === 75) {
        triggerHaptic('medium');
      } else {
        triggerHaptic('light');
      }
    }
  }, [progress, triggerHaptic]);

  const getLatestOdValues = () => {
    if (!liveOds || liveOds.R.length === 0) return null;
    return {
      R: liveOds.R[liveOds.R.length - 1] || 0,
      G: liveOds.G[liveOds.G.length - 1] || 0,
      B: liveOds.B[liveOds.B.length - 1] || 0,
      Y: liveOds.Y[liveOds.Y.length - 1] || 0
    };
  };

  const latestOd = getLatestOdValues();
  const isExtendedProcessing = progress >= 100;

  const getSNRColorClasses = () => {
    if (!lightingQuality) return 'bg-muted text-muted-foreground';
    switch (lightingQuality.class) {
      case 'excellent':
        return 'bg-green-500/20 text-green-600 dark:text-green-400 border-green-500/50';
      case 'good':
        return 'bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/50';
      case 'moderate':
        return 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/50';
      case 'poor':
        return 'bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/50';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getSNRIcon = () => {
    if (!lightingQuality) return null;
    switch (lightingQuality.class) {
      case 'excellent':
        return <Sun className="h-3.5 w-3.5" />;
      case 'good':
        return <Cloud className="h-3.5 w-3.5" />;
      case 'moderate':
        return <CloudOff className="h-3.5 w-3.5" />;
      case 'poor':
        return <AlertTriangle className="h-3.5 w-3.5" />;
      default:
        return null;
    }
  };

  const getSNRLabel = () => {
    if (!lightingQuality) return 'Unknown';
    switch (lightingQuality.class) {
      case 'excellent': return 'Excellent';
      case 'good': return 'Good';
      case 'moderate': return 'Moderate';
      case 'poor': return 'Poor';
      default: return 'Unknown';
    }
  };

  if (faceCoverageValid === false) {
    return (
      <div className="flex flex-col items-start gap-3 w-full max-w-[200px]">
        <div className="p-4 bg-destructive/10 border border-destructive rounded-lg">
          <div className="text-sm font-bold text-destructive">Face Coverage Insufficient</div>
          <div className="text-xs text-muted-foreground mt-1">Position face within the circle</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3 w-full sm:w-auto sm:min-w-[180px] sm:max-w-[220px]">
      {/* STOP BUTTON AT TOP */}
      <Button 
        onClick={onStop} 
        variant="destructive" 
        size="sm"
        className="w-full"
      >
        <Square className="mr-2 h-3 w-3" />
        Stop Scan
      </Button>

      {/* Status indicators */}
      <div className="flex flex-wrap sm:flex-col items-start gap-2">
        <div className="bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg animate-pulse">
          SCANNING
        </div>
        <Badge variant={faceDetected ? "default" : "destructive"} className="flex items-center gap-1 text-xs px-2 py-0.5">
          {faceDetected ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
          {faceDetected ? "Face OK" : "No Face"}
        </Badge>
        <LuxIndicator luxQuality={luxQuality} isMonitoring={isMonitoring} />
      </div>

      {/* SNR Quality Badge */}
      {lightingQuality && (
        <div className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border ${getSNRColorClasses()}`}>
          {getSNRIcon()}
          <div className="flex-1">
            <div className="text-xs font-semibold">SNR {getSNRLabel()}</div>
          </div>
          {lightingQuality.snr !== undefined && (
            <div className="text-xs font-mono font-bold">
              {(lightingQuality.snr * 100).toFixed(0)}%
            </div>
          )}
        </div>
      )}

      {/* Progress bar */}
      <div className="w-full">
        <div className="flex justify-between text-xs text-muted-foreground mb-1">
          <span>Progress</span>
          <span>{Math.round(Math.min(progress, 100))}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-red-500 transition-all duration-300 ease-out"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
        
        <div className="flex justify-between items-center text-xs text-muted-foreground mt-1">
          <span className="font-mono">
            {Math.floor(elapsedSeconds)}s / 60s
            {recommendedDuration > 60 && (
              <span className="text-amber-500 dark:text-amber-400 ml-1">
                +{recommendedDuration - 60}s
              </span>
            )}
          </span>
          {recommendedDuration > 60 ? (
            <span className="text-[10px] text-amber-500 dark:text-amber-400 font-medium">
              Extended
            </span>
          ) : (
            <span className="text-[10px] opacity-70">Standard</span>
          )}
        </div>
      </div>

      {/* Lighting Advisory Message */}
      {lightingQuality && (lightingQuality.class === 'poor' || lightingQuality.class === 'moderate') && lightingQuality.message && (
        <div className={`w-full p-2.5 rounded-lg border ${
          lightingQuality.class === 'poor' 
            ? 'bg-red-500/10 border-red-500/30' 
            : 'bg-amber-500/10 border-amber-500/30'
        }`}>
          <div className={`text-xs font-semibold mb-1 ${
            lightingQuality.class === 'poor' 
              ? 'text-red-600 dark:text-red-400' 
              : 'text-amber-600 dark:text-amber-400'
          }`}>
            ⚠ Lighting Advisory
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed">
            {lightingQuality.message}
          </div>
        </div>
      )}

      {/* HR Quality Indicator - Only visible for clinician/admin views */}
      {viewMode !== 'patient' && (
        <HRQualityIndicator
          currentHR={currentVitals.heartRate}
          signalQuality={confidenceScore / 100}
          isScanning={scanStatus === 'scanning'}
          compact={false}
          className="w-full"
        />
      )}

      {/* Extended processing message */}
      {isExtendedProcessing && (
        <div className="w-full p-3 bg-amber-500/20 border border-amber-500/50 rounded-lg animate-pulse">
          <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
            Please Wait
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Scan is processing...
          </div>
        </div>
      )}
    </div>
  );
};
