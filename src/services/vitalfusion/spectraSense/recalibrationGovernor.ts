/**
 * 🔁 SpectraSense_Recalibration_Governor
 * 
 * Monitors for baseline drift and enforces recalibration.
 * 
 * TRIGGERS:
 * - Consistency gate failure
 * - Sustained perfusion drop
 * - Signal quality degradation
 * - Device or camera change
 * 
 * ACTION:
 * - Invalidate baseline
 * - Prompt recalibration
 * - Suppress numeric outputs until baseline restored
 */

import { secureLog } from '@/utils/secureLogger';
import { baselineCalibrationController } from './baselineCalibrationController';

// ═══════════════════════════════════════════════════════════════════════════
// RECALIBRATION THRESHOLDS
// ═══════════════════════════════════════════════════════════════════════════

export const RECALIBRATION_THRESHOLDS = {
  /** Consecutive consistency failures before recalibration */
  CONSISTENCY_FAILURES_MAX: 3,
  
  /** Perfusion drop threshold (below this triggers concern) */
  PERFUSION_DROP_THRESHOLD: 0.4,
  
  /** Sustained perfusion drop duration (ms) - 2 minutes */
  PERFUSION_DROP_DURATION_MS: 2 * 60 * 1000,
  
  /** Signal quality degradation threshold */
  SIGNAL_QUALITY_MIN: 0.5,
  
  /** Consecutive low signal quality readings */
  LOW_SIGNAL_READINGS_MAX: 5,
};

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type RecalibrationTrigger = 
  | 'CONSISTENCY_GATE_FAILURE'
  | 'SUSTAINED_PERFUSION_DROP'
  | 'SIGNAL_QUALITY_DEGRADATION'
  | 'DEVICE_CHANGE'
  | 'CAMERA_CHANGE'
  | 'USER_REQUESTED'
  | 'BASELINE_STALE';

export interface RecalibrationState {
  needsRecalibration: boolean;
  trigger: RecalibrationTrigger | null;
  triggeredAt: string | null;
  message: string;
  suppressOutputs: boolean;
}

export interface DriftMonitorState {
  parameter: string;
  consistencyFailures: number;
  lowSignalReadings: number;
  perfusionDropStart: number | null;
  lastDeviceId: string | null;
  lastCameraId: string | null;
}

// ═══════════════════════════════════════════════════════════════════════════
// RECALIBRATION GOVERNOR
// ═══════════════════════════════════════════════════════════════════════════

export class RecalibrationGovernor {
  private monitorStates: Map<string, DriftMonitorState> = new Map();
  private recalibrationStates: Map<string, RecalibrationState> = new Map();
  
  /**
   * Report a consistency gate result
   */
  reportConsistencyGate(parameter: string, passed: boolean): void {
    const state = this.getOrCreateMonitorState(parameter);
    
    if (passed) {
      state.consistencyFailures = 0;
    } else {
      state.consistencyFailures++;
      
      if (state.consistencyFailures >= RECALIBRATION_THRESHOLDS.CONSISTENCY_FAILURES_MAX) {
        this.triggerRecalibration(parameter, 'CONSISTENCY_GATE_FAILURE');
      }
    }
    
    this.monitorStates.set(parameter, state);
  }
  
  /**
   * Report perfusion index reading
   */
  reportPerfusionIndex(parameter: string, perfusionIndex: number): void {
    const state = this.getOrCreateMonitorState(parameter);
    const now = Date.now();
    
    if (perfusionIndex < RECALIBRATION_THRESHOLDS.PERFUSION_DROP_THRESHOLD) {
      // Start or continue tracking low perfusion
      if (!state.perfusionDropStart) {
        state.perfusionDropStart = now;
      } else {
        const duration = now - state.perfusionDropStart;
        if (duration >= RECALIBRATION_THRESHOLDS.PERFUSION_DROP_DURATION_MS) {
          this.triggerRecalibration(parameter, 'SUSTAINED_PERFUSION_DROP');
        }
      }
    } else {
      // Reset perfusion drop tracking
      state.perfusionDropStart = null;
    }
    
    this.monitorStates.set(parameter, state);
  }
  
  /**
   * Report signal quality reading
   */
  reportSignalQuality(parameter: string, signalQuality: number): void {
    const state = this.getOrCreateMonitorState(parameter);
    
    if (signalQuality < RECALIBRATION_THRESHOLDS.SIGNAL_QUALITY_MIN) {
      state.lowSignalReadings++;
      
      if (state.lowSignalReadings >= RECALIBRATION_THRESHOLDS.LOW_SIGNAL_READINGS_MAX) {
        this.triggerRecalibration(parameter, 'SIGNAL_QUALITY_DEGRADATION');
      }
    } else {
      state.lowSignalReadings = 0;
    }
    
    this.monitorStates.set(parameter, state);
  }
  
  /**
   * Report device ID (triggers recalibration if changed)
   */
  reportDeviceId(parameter: string, deviceId: string): void {
    const state = this.getOrCreateMonitorState(parameter);
    
    if (state.lastDeviceId && state.lastDeviceId !== deviceId) {
      this.triggerRecalibration(parameter, 'DEVICE_CHANGE');
    }
    
    state.lastDeviceId = deviceId;
    this.monitorStates.set(parameter, state);
  }
  
  /**
   * Report camera ID (triggers recalibration if changed)
   */
  reportCameraId(parameter: string, cameraId: string): void {
    const state = this.getOrCreateMonitorState(parameter);
    
    if (state.lastCameraId && state.lastCameraId !== cameraId) {
      this.triggerRecalibration(parameter, 'CAMERA_CHANGE');
    }
    
    state.lastCameraId = cameraId;
    this.monitorStates.set(parameter, state);
  }
  
  /**
   * Trigger recalibration for a parameter
   */
  private triggerRecalibration(parameter: string, trigger: RecalibrationTrigger): void {
    // Invalidate baseline
    baselineCalibrationController.invalidateBaseline(parameter, trigger);
    
    // Set recalibration state
    const state: RecalibrationState = {
      needsRecalibration: true,
      trigger,
      triggeredAt: new Date().toISOString(),
      message: this.getTriggerMessage(trigger),
      suppressOutputs: true,
    };
    
    this.recalibrationStates.set(parameter, state);
    
    secureLog.log('🔁 Recalibration triggered', {
      parameter,
      trigger,
      message: state.message,
    });
  }
  
  /**
   * Get user-friendly message for trigger (avoiding "calibration" word)
   */
  private getTriggerMessage(trigger: RecalibrationTrigger): string {
    switch (trigger) {
      case 'CONSISTENCY_GATE_FAILURE':
        return 'Readings are inconsistent. Please set up your baseline again.';
      case 'SUSTAINED_PERFUSION_DROP':
        return 'Signal quality has dropped. Please ensure proper positioning.';
      case 'SIGNAL_QUALITY_DEGRADATION':
        return 'Unable to get a stable reading. Please check lighting and positioning.';
      case 'DEVICE_CHANGE':
        return 'New device detected. Please set up your baseline for this device.';
      case 'CAMERA_CHANGE':
        return 'Camera changed. Please set up your baseline with this camera.';
      case 'USER_REQUESTED':
        return 'Setting up your baseline...';
      case 'BASELINE_STALE':
        return 'Your baseline needs to be refreshed.';
      default:
        return 'Please set up your baseline again.';
    }
  }
  
  /**
   * Mark recalibration as complete
   */
  completeRecalibration(parameter: string): void {
    const state = this.recalibrationStates.get(parameter);
    if (state) {
      state.needsRecalibration = false;
      state.suppressOutputs = false;
      state.trigger = null;
      state.triggeredAt = null;
      state.message = 'Baseline restored';
      
      this.recalibrationStates.set(parameter, state);
      
      // Reset monitor state
      const monitorState = this.getOrCreateMonitorState(parameter);
      monitorState.consistencyFailures = 0;
      monitorState.lowSignalReadings = 0;
      monitorState.perfusionDropStart = null;
      this.monitorStates.set(parameter, monitorState);
      
      secureLog.log('✅ Recalibration completed', { parameter });
    }
  }
  
  /**
   * Request recalibration from user
   */
  requestRecalibration(parameter: string): void {
    this.triggerRecalibration(parameter, 'USER_REQUESTED');
  }
  
  /**
   * Get recalibration state for a parameter
   */
  getRecalibrationState(parameter: string): RecalibrationState {
    return this.recalibrationStates.get(parameter) || {
      needsRecalibration: false,
      trigger: null,
      triggeredAt: null,
      message: '',
      suppressOutputs: false,
    };
  }
  
  /**
   * ENFORCEMENT: Check if outputs should be suppressed
   */
  shouldSuppressOutputs(parameter: string): boolean {
    const state = this.recalibrationStates.get(parameter);
    return state?.suppressOutputs ?? false;
  }
  
  /**
   * ENFORCEMENT: Check if recalibration is needed
   */
  needsRecalibration(parameter: string): boolean {
    const state = this.recalibrationStates.get(parameter);
    return state?.needsRecalibration ?? false;
  }
  
  /**
   * Get or create monitor state for parameter
   */
  private getOrCreateMonitorState(parameter: string): DriftMonitorState {
    let state = this.monitorStates.get(parameter);
    if (!state) {
      state = {
        parameter,
        consistencyFailures: 0,
        lowSignalReadings: 0,
        perfusionDropStart: null,
        lastDeviceId: null,
        lastCameraId: null,
      };
    }
    return state;
  }
}

// Export singleton instance
export const recalibrationGovernor = new RecalibrationGovernor();
