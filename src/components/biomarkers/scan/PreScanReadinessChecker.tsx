/**
 * PreScanReadinessChecker
 * 
 * Visual component for real-time AI pre-scan verification.
 * Displays distance, lighting, and stability status with dynamic feedback.
 */

import React from 'react';
import { Check, AlertTriangle, Loader2, Ruler, Sun, Activity, Fingerprint } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DistanceStatus, LightingStatus, StabilityStatus } from '@/hooks/usePreScanReadiness';

interface PreScanReadinessCheckerProps {
  scanMode: 'face' | 'finger';
  
  // Face mode props
  distanceStatus: DistanceStatus;
  distanceMessage: string;
  faceCoveragePercent: number;
  
  lightingStatus: LightingStatus;
  lightingMessage: string;
  luxValue: number;
  
  stabilityStatus: StabilityStatus;
  stabilityMessage: string;
  
  // Finger mode props
  fingerDetected: boolean;
  fingerCoverage: number;
  flashRecommended: boolean;
  
  isReady: boolean;
  
  // Compact mode for overlay display
  compact?: boolean;
}

const StatusBadge: React.FC<{
  status: 'checking' | 'success' | 'warning' | 'error';
  label: string;
}> = ({ status, label }) => {
  // United Airlines themed status colors with high contrast
  const statusStyles = {
    checking: 'bg-[hsl(var(--united-blue-muted))]/30 text-[hsl(210,100%,20%)] dark:text-[hsl(210,100%,80%)] border-[hsl(var(--united-navy))]/40',
    success: 'bg-[hsl(142,76%,36%)]/20 text-[hsl(142,76%,25%)] dark:text-[hsl(142,76%,65%)] border-[hsl(142,76%,36%)]/40',
    warning: 'bg-[hsl(var(--united-gold))]/20 text-[hsl(45,50%,30%)] dark:text-[hsl(var(--united-gold))] border-[hsl(var(--united-gold))]/40',
    error: 'bg-[hsl(0,84%,60%)]/20 text-[hsl(0,84%,40%)] dark:text-[hsl(0,84%,70%)] border-[hsl(0,84%,60%)]/40'
  };
  
  const StatusIcon = {
    checking: <Loader2 className="w-3 h-3 animate-spin" />,
    success: <Check className="w-3 h-3" />,
    warning: <AlertTriangle className="w-3 h-3" />,
    error: <AlertTriangle className="w-3 h-3" />
  }[status];
  
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border',
      statusStyles[status]
    )}>
      {StatusIcon}
      {label}
    </span>
  );
};

const CheckRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  status: 'checking' | 'success' | 'warning' | 'error';
  statusLabel: string;
  message: string;
  detail?: string;
}> = ({ icon, label, status, statusLabel, message, detail }) => (
  <div className="flex items-start gap-3 py-2.5 border-b border-[hsl(var(--united-navy))]/10 dark:border-[hsl(var(--united-gold))]/20 last:border-b-0">
    <div className={cn(
      'flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center border',
      status === 'success' ? 'bg-[hsl(142,76%,36%)]/15 text-[hsl(142,76%,30%)] dark:text-[hsl(142,76%,60%)] border-[hsl(142,76%,36%)]/30' :
      status === 'warning' ? 'bg-[hsl(var(--united-gold))]/15 text-[hsl(45,50%,35%)] dark:text-[hsl(var(--united-gold))] border-[hsl(var(--united-gold))]/30' :
      status === 'error' ? 'bg-[hsl(0,84%,60%)]/15 text-[hsl(0,84%,45%)] dark:text-[hsl(0,84%,65%)] border-[hsl(0,84%,60%)]/30' :
      'bg-[hsl(var(--united-navy))]/10 text-[hsl(var(--united-navy))] dark:text-[hsl(210,100%,75%)] border-[hsl(var(--united-navy))]/20'
    )}>
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[hsl(var(--united-navy))] dark:text-foreground">{label}</span>
        <StatusBadge status={status} label={statusLabel} />
      </div>
      <p className="text-xs text-[hsl(var(--united-navy))]/70 dark:text-muted-foreground mt-1">{message}</p>
      {detail && (
        <p className="text-xs text-[hsl(var(--united-navy))]/50 dark:text-muted-foreground/70 mt-0.5">{detail}</p>
      )}
    </div>
  </div>
);

export const PreScanReadinessChecker: React.FC<PreScanReadinessCheckerProps> = ({
  scanMode,
  distanceStatus,
  distanceMessage,
  faceCoveragePercent,
  lightingStatus,
  lightingMessage,
  luxValue,
  stabilityStatus,
  stabilityMessage,
  fingerDetected,
  fingerCoverage,
  flashRecommended,
  isReady,
  compact = false
}) => {
  // Map status to display format
  const getDistanceDisplayStatus = (): 'checking' | 'success' | 'warning' | 'error' => {
    if (distanceStatus === 'checking') return 'checking';
    if (distanceStatus === 'optimal') return 'success';
    return 'warning';
  };
  
  const getLightingDisplayStatus = (): 'checking' | 'success' | 'warning' | 'error' => {
    if (lightingStatus === 'checking') return 'checking';
    if (lightingStatus === 'excellent' || lightingStatus === 'good') return 'success';
    if (lightingStatus === 'moderate') return 'warning';
    return 'error';
  };
  
  const getStabilityDisplayStatus = (): 'checking' | 'success' | 'warning' | 'error' => {
    if (stabilityStatus === 'checking') return 'checking';
    if (stabilityStatus === 'stable') return 'success';
    return 'warning';
  };
  
  const getDistanceLabel = (): string => {
    if (distanceStatus === 'checking') return 'CHECKING';
    if (distanceStatus === 'optimal') return 'OPTIMAL';
    if (distanceStatus === 'too-far') return 'TOO FAR';
    return 'TOO CLOSE';
  };
  
  const getLightingLabel = (): string => {
    if (lightingStatus === 'checking') return 'CHECKING';
    return lightingStatus.toUpperCase();
  };
  
  const getStabilityLabel = (): string => {
    if (stabilityStatus === 'checking') return 'CHECKING';
    if (stabilityStatus === 'stable') return 'STABLE';
    return 'MOVING';
  };

  // Compact mode - minimal display for overlay inside camera frame
  if (compact) {
    return (
      <div className="rounded-lg bg-white/10 backdrop-blur-sm p-2 space-y-1">
        {/* Compact Header */}
        <div className="flex items-center gap-1.5 pb-1 border-b border-white/20">
          <div className={cn(
            'w-2 h-2 rounded-full',
            isReady ? 'bg-green-400 animate-pulse' : 'bg-yellow-400 animate-pulse'
          )} />
          <span className="text-[10px] font-bold uppercase tracking-wide text-white/90">
            AI Verification
          </span>
        </div>
        
        {/* Compact Status Rows */}
        <div className="grid grid-cols-3 gap-1 text-[10px]">
          {scanMode === 'face' ? (
            <>
              {/* Distance */}
              <div className={cn(
                'flex items-center gap-1 px-1.5 py-0.5 rounded',
                getDistanceDisplayStatus() === 'success' ? 'bg-green-500/30 text-green-300' :
                getDistanceDisplayStatus() === 'warning' ? 'bg-yellow-500/30 text-yellow-300' :
                'bg-white/20 text-white/70'
              )}>
                <Ruler className="w-2.5 h-2.5" />
                <span className="font-medium truncate">{getDistanceLabel()}</span>
              </div>
              
              {/* Lighting */}
              <div className={cn(
                'flex items-center gap-1 px-1.5 py-0.5 rounded',
                getLightingDisplayStatus() === 'success' ? 'bg-green-500/30 text-green-300' :
                getLightingDisplayStatus() === 'warning' ? 'bg-yellow-500/30 text-yellow-300' :
                getLightingDisplayStatus() === 'error' ? 'bg-red-500/30 text-red-300' :
                'bg-white/20 text-white/70'
              )}>
                <Sun className="w-2.5 h-2.5" />
                <span className="font-medium truncate">{getLightingLabel()}</span>
              </div>
              
              {/* Stability */}
              <div className={cn(
                'flex items-center gap-1 px-1.5 py-0.5 rounded',
                getStabilityDisplayStatus() === 'success' ? 'bg-green-500/30 text-green-300' :
                getStabilityDisplayStatus() === 'warning' ? 'bg-yellow-500/30 text-yellow-300' :
                'bg-white/20 text-white/70'
              )}>
                <Activity className="w-2.5 h-2.5" />
                <span className="font-medium truncate">{getStabilityLabel()}</span>
              </div>
            </>
          ) : (
            <>
              {/* Finger */}
              <div className={cn(
                'flex items-center gap-1 px-1.5 py-0.5 rounded col-span-2',
                fingerDetected ? 'bg-green-500/30 text-green-300' : 'bg-yellow-500/30 text-yellow-300'
              )}>
                <Fingerprint className="w-2.5 h-2.5" />
                <span className="font-medium">{fingerDetected ? 'DETECTED' : 'NOT FOUND'}</span>
              </div>
              
              {/* Lighting */}
              <div className={cn(
                'flex items-center gap-1 px-1.5 py-0.5 rounded',
                getLightingDisplayStatus() === 'success' ? 'bg-green-500/30 text-green-300' :
                getLightingDisplayStatus() === 'warning' ? 'bg-yellow-500/30 text-yellow-300' :
                'bg-white/20 text-white/70'
              )}>
                <Sun className="w-2.5 h-2.5" />
                <span className="font-medium truncate">{getLightingLabel()}</span>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Full mode - standard display for side panel
  return (
    <div className="rounded-xl border-2 border-[hsl(var(--united-navy))]/30 dark:border-[hsl(var(--united-gold))]/40 bg-white/95 dark:bg-[hsl(var(--united-navy))]/90 backdrop-blur-sm shadow-lg p-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4 pb-3 border-b-2 border-[hsl(var(--united-navy))]/20 dark:border-[hsl(var(--united-gold))]/30">
        <div className={cn(
          'w-2.5 h-2.5 rounded-full',
          isReady ? 'bg-[hsl(142,76%,36%)] animate-pulse shadow-[0_0_8px_hsl(142,76%,36%)]' : 'bg-[hsl(var(--united-gold))] animate-pulse shadow-[0_0_8px_hsl(var(--united-gold))]'
        )} />
        <span className="text-xs font-bold uppercase tracking-wider text-[hsl(var(--united-navy))] dark:text-[hsl(var(--united-gold))]">
          AI Pre-Scan Verification
        </span>
      </div>
      
      {scanMode === 'face' ? (
        <>
          {/* Distance Check */}
          <CheckRow
            icon={<Ruler className="w-4 h-4" />}
            label="Distance"
            status={getDistanceDisplayStatus()}
            statusLabel={getDistanceLabel()}
            message={distanceMessage}
            detail={faceCoveragePercent > 0 ? `Face coverage: ${faceCoveragePercent}%` : undefined}
          />
          
          {/* Lighting Check */}
          <CheckRow
            icon={<Sun className="w-4 h-4" />}
            label="Lighting"
            status={getLightingDisplayStatus()}
            statusLabel={getLightingLabel()}
            message={lightingMessage}
            detail={luxValue > 0 ? `~${luxValue} lux` : undefined}
          />
          
          {/* Stability Check */}
          <CheckRow
            icon={<Activity className="w-4 h-4" />}
            label="Stability"
            status={getStabilityDisplayStatus()}
            statusLabel={getStabilityLabel()}
            message={stabilityMessage}
          />
        </>
      ) : (
        <>
          {/* Finger Detection */}
          <CheckRow
            icon={<Fingerprint className="w-4 h-4" />}
            label="Finger"
            status={fingerDetected ? 'success' : 'warning'}
            statusLabel={fingerDetected ? 'DETECTED' : 'NOT FOUND'}
            message={fingerDetected ? 'Finger covering camera' : 'Place finger firmly over camera lens'}
            detail={fingerCoverage > 0 ? `Coverage: ${fingerCoverage}%` : undefined}
          />
          
          {/* Lighting Check */}
          <CheckRow
            icon={<Sun className="w-4 h-4" />}
            label="Lighting"
            status={getLightingDisplayStatus()}
            statusLabel={getLightingLabel()}
            message={lightingMessage}
            detail={flashRecommended ? '💡 Flash recommended for better results' : undefined}
          />
        </>
      )}
      
      {/* Ready Status */}
      <div className={cn(
        'mt-4 py-2.5 px-4 rounded-lg text-center text-sm font-semibold border-2',
        isReady 
          ? 'bg-[hsl(142,76%,36%)]/15 text-[hsl(142,76%,25%)] dark:text-[hsl(142,76%,70%)] border-[hsl(142,76%,36%)]/40' 
          : 'bg-[hsl(var(--united-navy))]/10 dark:bg-[hsl(var(--united-gold))]/10 text-[hsl(var(--united-navy))] dark:text-[hsl(var(--united-gold))] border-[hsl(var(--united-navy))]/20 dark:border-[hsl(var(--united-gold))]/30'
      )}>
        {isReady ? (
          <span className="flex items-center justify-center gap-2">
            <Check className="w-4 h-4" />
            Ready to start scan
          </span>
        ) : (
          <span>Adjust position to continue</span>
        )}
      </div>
    </div>
  );
};
