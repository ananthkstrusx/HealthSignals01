import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CalibrationStateEnum as CalibrationState,
  CalibrationConfidenceLevel,
  UserCalibrationProfile,
  CalibratedOutput,
  ScanQualityAssessment,
  CalibrationAuditEntry
} from '@/services/acuvital/calibrationFusion/stateTypes';
import {
  getCalibrationProfile,
  initializeCalibrationProfile,
  recordEligibleScan,
  recordRejectedScan,
  getCalibrationStatusMessage,
  updateDeviceSignature
} from '@/services/acuvital/calibrationFusion/calibrationStateMachine';
import {
  assessScanQuality,
  computeQualityFromContext
} from '@/services/acuvital/calibrationFusion/qualityGating';
import {
  storeBaselineScan,
  updateProfileBaseline
} from '@/services/acuvital/calibrationFusion/baselineEngine';
import {
  processBlendedPrediction,
  updateBlendingWeight,
  getBlendingInfo
} from '@/services/acuvital/calibrationFusion/blendingEngine';
import {
  requestRecalibration,
  autoResetIfNeeded,
  getResetStatus
} from '@/services/acuvital/calibrationFusion/resetEngine';
import {
  getConsistencyStatus
} from '@/services/acuvital/calibrationFusion/consistencyGatingService';
import {
  getAuditSummary,
  getRecentAuditEntries,
  logScanAccepted,
  logScanRejected
} from '@/services/acuvital/calibrationFusion/auditService';

interface UseCalibrationOptions {
  userId: string;
  deviceSignature?: string;
  autoInitialize?: boolean;
}

interface UseCalibrationReturn {
  // State
  profile: UserCalibrationProfile | null;
  state: CalibrationState;
  confidenceLevel: CalibrationConfidenceLevel;
  scanCount: number;
  blendingWeight: number;
  isCalibrated: boolean;
  isPersonalized: boolean;
  
  // Status messages
  statusMessage: string;
  consistencyStatus: {
    status: 'good' | 'warning' | 'poor';
    message: string;
    recommendations: string[];
  };
  
  // Actions
  processScan: (
    scanId: string,
    parameter: string,
    rawValue: number,
    context: { lqi: number; vpq: number }
  ) => CalibratedOutput;
  triggerReset: () => void;
  refreshProfile: () => void;
  
  // Quality
  assessQuality: (context: { lqi: number; vpq: number }) => ScanQualityAssessment;
  
  // Audit (for super users)
  getAuditLogs: (count?: number) => CalibrationAuditEntry[];
  getAuditStats: () => ReturnType<typeof getAuditSummary>;
  
  // Reset status
  resetNeeded: boolean;
  resetReason?: string;
}

/**
 * React hook for VitalFusion Calibration Engine
 */
export function useCalibration({
  userId,
  deviceSignature = 'default-device',
  autoInitialize = true
}: UseCalibrationOptions): UseCalibrationReturn {
  const [profile, setProfile] = useState<UserCalibrationProfile | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Initialize or load profile
  useEffect(() => {
    if (!userId) return;

    let currentProfile = getCalibrationProfile(userId);
    
    if (!currentProfile && autoInitialize) {
      currentProfile = initializeCalibrationProfile(userId, deviceSignature);
    }
    
    // Check for device change
    if (currentProfile) {
      const resetResult = autoResetIfNeeded(userId, deviceSignature);
      if (resetResult) {
        currentProfile = getCalibrationProfile(userId);
      }
    }
    
    setProfile(currentProfile);
  }, [userId, deviceSignature, autoInitialize, refreshTrigger]);

  // Derived state
  const state = profile?.currentState ?? CalibrationState.Uncalibrated;
  const confidenceLevel = profile?.confidenceLevel ?? CalibrationConfidenceLevel.Low;
  const scanCount = profile?.eligibleScans ?? 0;
  const blendingWeight = profile?.blendingWeight ?? 0;
  const isCalibrated = state === CalibrationState.Calibrated;
  const isPersonalized = blendingWeight > 0;

  // Status message
  const statusMessage = useMemo(() => {
    if (!profile) return 'Not calibrated';
    return getCalibrationStatusMessage(profile);
  }, [profile]);

  // Consistency status
  const consistencyStatus = useMemo(() => {
    if (!userId) {
      return { status: 'good' as const, message: '', recommendations: [] };
    }
    return getConsistencyStatus(userId);
  }, [userId, refreshTrigger]);

  // Reset status
  const resetStatus = useMemo(() => {
    if (!userId) return { needsReset: false };
    return getResetStatus(userId);
  }, [userId, refreshTrigger]);

  // Assess quality
  const assessQuality = useCallback((context: { lqi: number; vpq: number }): ScanQualityAssessment => {
    const metrics = computeQualityFromContext(context);
    return assessScanQuality(crypto.randomUUID(), metrics);
  }, []);

  // Process scan with full calibration pipeline
  const processScan = useCallback((
    scanId: string,
    parameter: string,
    rawValue: number,
    context: { lqi: number; vpq: number }
  ): CalibratedOutput => {
    if (!userId) {
      return {
        parameter,
        rawValue,
        globalEstimate: rawValue,
        personalizedEstimate: rawValue,
        finalValue: rawValue,
        blendingWeight: 0,
        calibrationState: CalibrationState.Uncalibrated,
        confidenceLevel: CalibrationConfidenceLevel.Low,
        isPersonalized: false,
        displayLabel: 'Estimated',
        displayMessage: 'User not identified',
        timestamp: new Date().toISOString()
      };
    }

    // Assess quality
    const metrics = computeQualityFromContext(context);
    const qualityAssessment = assessScanQuality(scanId, metrics);

    if (qualityAssessment.eligible) {
      // Record eligible scan
      recordEligibleScan(userId, scanId);
      
      // Store for baseline
      storeBaselineScan(userId, parameter.toLowerCase(), rawValue, qualityAssessment, deviceSignature);
      
      // Update baseline
      updateProfileBaseline(userId, parameter.toLowerCase());
      
      // Update blending weight
      updateBlendingWeight(userId);
      
      // Log acceptance
      logScanAccepted(userId, scanId, qualityAssessment, parameter);
    } else {
      // Record rejected scan
      recordRejectedScan(userId, scanId, qualityAssessment.rejectionReasons);
      
      // Log rejection
      logScanRejected(userId, scanId, qualityAssessment);
    }

    // Process with blending
    const output = processBlendedPrediction(userId, parameter, rawValue);
    
    // Refresh profile
    setRefreshTrigger(prev => prev + 1);
    
    return output;
  }, [userId, deviceSignature]);

  // Trigger reset
  const triggerReset = useCallback(() => {
    if (!userId) return;
    requestRecalibration(userId);
    setRefreshTrigger(prev => prev + 1);
  }, [userId]);

  // Refresh profile
  const refreshProfile = useCallback(() => {
    setRefreshTrigger(prev => prev + 1);
  }, []);

  // Get audit logs
  const getAuditLogs = useCallback((count: number = 20): CalibrationAuditEntry[] => {
    if (!userId) return [];
    return getRecentAuditEntries(userId, count);
  }, [userId]);

  // Get audit stats
  const getAuditStats = useCallback(() => {
    if (!userId) {
      return {
        totalEntries: 0,
        scansAccepted: 0,
        scansRejected: 0,
        baselineUpdates: 0,
        personalizationUpdates: 0,
        stateTransitions: 0,
        resets: 0,
        lastActivity: null
      };
    }
    return getAuditSummary(userId);
  }, [userId]);

  return {
    // State
    profile,
    state,
    confidenceLevel,
    scanCount,
    blendingWeight,
    isCalibrated,
    isPersonalized,
    
    // Status
    statusMessage,
    consistencyStatus,
    
    // Actions
    processScan,
    triggerReset,
    refreshProfile,
    
    // Quality
    assessQuality,
    
    // Audit
    getAuditLogs,
    getAuditStats,
    
    // Reset status
    resetNeeded: resetStatus.needsReset,
    resetReason: resetStatus.message
  };
}
