/**
 * AcuVital Vitals Panel - Standardized Tile Format
 * 
 * PRECISION ENGINE: Uses OD extraction + clinical formulae for AI/ML inference
 * 
 * Pipeline:
 * 1. rPPG → OD values (Beer-Lambert) → Feature extraction
 * 2. Clinical formulae validate physiological ranges
 * 3. ML layer applies calibration corrections (if anchors exist)
 * 4. Temporal smoothing ensures signal stability
 * 
 * Displays each vital with:
 * - Parameter Name
 * - Risk Band (formula-derived)
 * - Value Range with Unit (AI Estimate tooltip)
 * - Calibration Status (enables ML Active mode)
 * - "AI Estimate" label
 */

import React, { useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, Activity, Thermometer, Wind, Droplets, Clock, Globe, Brain, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { AcuVitalRiskBandBadge } from '../ui/AcuVitalRiskBandDisplay';
import { AcuVitalAIEstimateTooltip } from '../ui/AcuVitalAIEstimateTooltip';
import { 
  RiskBandOutput, 
  calculateHeartRateRiskBand, 
  calculateBloodPressureRiskBand,
  calculateSpO2RiskBand,
  calculateGenericRiskBand,
  RiskBandInput,
  TemporalWindow,
} from '@/services/acuvital/riskBandService';
import { 
  RiskBandLevel, 
  RISK_BAND_COLORS,
} from '@/config/acuvitalRiskBands.config';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { useAcuVitalVitals, useAcuVitalScanResults } from '@/hooks/acuvital/useAcuVitalScanResults';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';
import { useAcuVitalDatabaseFallback } from '@/hooks/acuvital/useAcuVitalDatabaseFallback';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { usePhysiologicalIntelligence } from '@/hooks/acuvital/usePhysiologicalIntelligence';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatValueAsBand, detectSpike } from '@/utils/acuvital/valueBandFormatter';
import { SpikeBadge } from '../ui/SpikeBadge';
import type { MetricType } from '@/utils/acuvital/valueBandFormatter';

// ============================================================================
// TYPES
// ============================================================================

interface VitalMetricInput {
  label: string;
  estimatedValue: number;
  unit: string;
  confidence: number;
  icon: React.ElementType;
  temporalWindows?: TemporalWindow[];
  metricType: 'heart_rate' | 'blood_pressure_systolic' | 'blood_pressure_diastolic' | 'spo2' | 'temperature' | 'respiratory_rate';
}

interface AcuVitalsPanelProps {
  metrics?: VitalMetricInput[];
  bloodPressure?: {
    systolic: VitalMetricInput;
    diastolic: VitalMetricInput;
  };
}

// ============================================================================
// DEFAULT DATA
// ============================================================================

const createDefaultWindows = (): TemporalWindow[] => [
  { value: 0, timestamp: new Date(), confidence: 0 },
];

const DEFAULT_METRICS: VitalMetricInput[] = [
  { label: 'Heart Rate', estimatedValue: 0, unit: 'BPM', confidence: 0.0, icon: Heart, metricType: 'heart_rate', temporalWindows: createDefaultWindows() },
  { label: 'Respiratory Rate', estimatedValue: 0, unit: 'br/min', confidence: 0.0, icon: Wind, metricType: 'respiratory_rate', temporalWindows: createDefaultWindows() },
  { label: 'SpO₂', estimatedValue: 0, unit: '%', confidence: 0.0, icon: Droplets, metricType: 'spo2', temporalWindows: createDefaultWindows() },
  { label: 'Temperature', estimatedValue: 0, unit: '°C', confidence: 0.0, icon: Thermometer, metricType: 'temperature', temporalWindows: createDefaultWindows() },
];

const DEFAULT_BLOOD_PRESSURE = {
  systolic: { label: 'Systolic', estimatedValue: 0, unit: 'mmHg', confidence: 0.0, icon: Activity, metricType: 'blood_pressure_systolic' as const, temporalWindows: createDefaultWindows() },
  diastolic: { label: 'Diastolic', estimatedValue: 0, unit: 'mmHg', confidence: 0.0, icon: Activity, metricType: 'blood_pressure_diastolic' as const, temporalWindows: createDefaultWindows() },
};

// Risk band configs for local metrics
const TEMPERATURE_RISK_BANDS = [
  { level: 'Low' as RiskBandLevel, range: { min: 36.1, max: 37.2 }, label: 'Normal' },
  { level: 'Moderate' as RiskBandLevel, range: { min: 35.5, max: 36.0 }, label: 'Low normal' },
  { level: 'Moderate' as RiskBandLevel, range: { min: 37.3, max: 37.8 }, label: 'Low-grade fever' },
  { level: 'Elevated' as RiskBandLevel, range: { min: 37.9, max: 38.9 }, label: 'Fever' },
  { level: 'High' as RiskBandLevel, range: { min: 39.0, max: 42.0 }, label: 'High fever' },
];

const RESPIRATORY_RATE_RISK_BANDS = [
  { level: 'Low' as RiskBandLevel, range: { min: 12, max: 20 }, label: 'Normal' },
  { level: 'Moderate' as RiskBandLevel, range: { min: 8, max: 11.99 }, label: 'Low - bradypnea' },
  { level: 'Moderate' as RiskBandLevel, range: { min: 20.01, max: 24 }, label: 'Slightly elevated' },
  { level: 'Elevated' as RiskBandLevel, range: { min: 24.01, max: 30 }, label: 'Elevated' },
  { level: 'High' as RiskBandLevel, range: { min: 30.01, max: 60 }, label: 'Tachypnea' },
  { level: 'High' as RiskBandLevel, range: { min: 0, max: 7.99 }, label: 'Critical low' },
];

// Default reference ranges for anchor-first display
const VITAL_REFERENCE_RANGES: Record<string, { range: string; unit: string }> = {
  heart_rate: { range: '60-100', unit: 'bpm' },
  respiratory_rate: { range: '12-20', unit: 'br/min' },
  spo2: { range: '95-100', unit: '%' },
  temperature: { range: '36.1-37.2', unit: '°C' },
  blood_pressure_systolic: { range: '90-120', unit: 'mmHg' },
  blood_pressure_diastolic: { range: '60-80', unit: 'mmHg' },
};

// ============================================================================
// HELPERS
// ============================================================================

function calculateMetricRiskBand(metric: VitalMetricInput): RiskBandOutput {
  const input: RiskBandInput = {
    estimatedValue: metric.estimatedValue,
    temporalWindows: metric.temporalWindows || [],
    confidenceScore: metric.confidence,
  };

  switch (metric.metricType) {
    case 'heart_rate':
      return calculateHeartRateRiskBand(input);
    case 'spo2':
      return calculateSpO2RiskBand(input);
    case 'temperature':
      return calculateGenericRiskBand(input, TEMPERATURE_RISK_BANDS, '°C');
    case 'respiratory_rate':
      return calculateGenericRiskBand(input, RESPIRATORY_RATE_RISK_BANDS, 'br/min');
    default:
      return {
        riskBand: 'Indeterminate',
        valueRange: 'Unknown',
        confidence: 'Insufficient',
        temporalStabilityPassed: false,
        clinicalAnchorApplied: false,
      };
  }
}

/**
 * Calculate anchor-based risk band when calibrated but no scan data
 */
function getAnchorBasedRiskBand(
  metricType: string, 
  anchorValue: number
): { riskBand: RiskBandLevel; valueRange: string } {
  const ref = VITAL_REFERENCE_RANGES[metricType];
  if (!ref) return { riskBand: 'Indeterminate', valueRange: 'Unknown' };
  
  const [minStr, maxStr] = ref.range.split('-');
  const min = parseFloat(minStr);
  const max = parseFloat(maxStr);
  
  // Simple risk calculation based on anchor value
  if (anchorValue >= min && anchorValue <= max) {
    return { riskBand: 'Low', valueRange: `${ref.range} ${ref.unit}` };
  } else if (anchorValue < min * 0.9 || anchorValue > max * 1.1) {
    return { riskBand: 'Elevated', valueRange: `${ref.range} ${ref.unit}` };
  } else {
    return { riskBand: 'Moderate', valueRange: `${ref.range} ${ref.unit}` };
  }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function AcuVitalsPanel({ 
  metrics: propMetrics,
  bloodPressure: propBloodPressure,
}: AcuVitalsPanelProps) {
  const { getAnchor } = useUnifiedAnchors();
  const { user } = useAuth();
  
  // Get live scan results AND suppression state from the AcuVital pipeline
  const liveVitals = useAcuVitalVitals();
  const { isSuppressed } = useAcuVitalScanResults();
  
  // PRIORITY 1: Zustand store data (aligned with TwinSphere)
  const storeVitals = useAcuVitalDataStore((state) => state.latestScan?.vitals);
  
  // v8.0.0: Check if a scan is in progress (store was cleared at scan start)
  const isScanInProgress = useAcuVitalDataStore((state) => state.isScanInProgress);
  
  // PRIORITY 2: Database fallback (when store is empty, e.g., after page refresh)
  const { vitals: dbVitals, timestamp: dbTimestamp, isLoading: dbLoading } = useAcuVitalDatabaseFallback(user?.id);
  const storeTimestamp = useAcuVitalDataStore((state) => state.latestScan?.timestamp);
  
  // Track scan timestamp for display
  const lastScanTimestamp = useMemo(() => {
    // Check Zustand store first (same source as TwinSphere)
    if (storeTimestamp) {
      return storeTimestamp;
    }
    // Check database fallback timestamp
    if (dbTimestamp) {
      return dbTimestamp;
    }
    // Check for live vitals
    if (liveVitals) {
      return new Date();
    }
    // Fallback to any anchor timestamp
    const hrAnchor = getAnchor('heart_rate');
    const bpAnchor = getAnchor('blood_pressure_systolic');
    const anchorDate = hrAnchor?.sourceDate || bpAnchor?.sourceDate;
    return anchorDate ? new Date(anchorDate) : null;
  }, [storeTimestamp, dbTimestamp, liveVitals, getAnchor]);
  
  // Helper to get anchor value with fallback
  const getAnchorValue = (metricType: string, defaultValue: number): number => {
    const anchor = getAnchor(metricType);
    return anchor?.anchorValue ?? defaultValue;
  };
  
  // Merge live scan data with props/defaults
  // PRIORITY: 1) Zustand store 2) Database fallback 3) Event-based liveVitals 4) Anchors
  // v8.0.0: If store was cleared (new scan started), show zeros until new results arrive
  const metrics = useMemo(() => {
    const createWindows = (value: number, confidence: number): TemporalWindow[] => [
      { value, timestamp: new Date(), confidence },
      { value: value * 0.98, timestamp: new Date(Date.now() - 3000), confidence: confidence * 0.95 },
      { value: value * 1.01, timestamp: new Date(Date.now() - 6000), confidence: confidence * 0.9 },
    ];
    
    // v8.0.0: If scan is in progress (store was cleared), show zeros until new results arrive
    // This prevents showing stale anchor values when a new scan has just started
    if (isScanInProgress) {
      console.log('📊 AcuVitalsPanel: Scan in progress - showing zeros until results arrive');
      return DEFAULT_METRICS;
    }
    
    // v8.0.0: Check if Zustand store has data (will be null/empty after clearData() on scan start)
    // PRIORITY 1: Check Zustand store first (aligns with TwinSphere)
    const hasStoreData = storeVitals && storeVitals.heartRate && storeVitals.heartRate > 0;
    
    if (hasStoreData) {
      console.log('📊 AcuVitalsPanel: Using Zustand store data', storeVitals);
      return [
        { 
          label: 'Heart Rate', 
          estimatedValue: storeVitals.heartRate ?? 0, 
          unit: 'BPM', 
          confidence: 0.7, 
          icon: Heart, 
          metricType: 'heart_rate' as const, 
          temporalWindows: createWindows(storeVitals.heartRate ?? 0, 0.7) 
        },
        { 
          label: 'Respiratory Rate', 
          estimatedValue: storeVitals.respiratoryRate ?? 16, 
          unit: 'br/min', 
          confidence: 0.7, 
          icon: Wind, 
          metricType: 'respiratory_rate' as const, 
          temporalWindows: createWindows(storeVitals.respiratoryRate ?? 16, 0.7) 
        },
        { 
          label: 'SpO₂', 
          estimatedValue: storeVitals.spo2 ?? 97, 
          unit: '%', 
          confidence: 0.7, 
          icon: Droplets, 
          metricType: 'spo2' as const, 
          temporalWindows: createWindows(storeVitals.spo2 ?? 97, 0.7) 
        },
        { 
          label: 'Temperature', 
          estimatedValue: storeVitals.temperature ?? 36.5, 
          unit: '°C', 
          confidence: 0.7, 
          icon: Thermometer, 
          metricType: 'temperature' as const, 
          temporalWindows: createWindows(storeVitals.temperature ?? 36.5, 0.7) 
        },
      ];
    }
    
    // PRIORITY 2: Check database fallback (persisted data after page refresh)
    const hasDbData = dbVitals && dbVitals.heartRate && dbVitals.heartRate > 0;
    
    if (hasDbData) {
      console.log('📊 AcuVitalsPanel: Using database fallback data', dbVitals);
      return [
        { 
          label: 'Heart Rate', 
          estimatedValue: dbVitals.heartRate ?? 0, 
          unit: 'BPM', 
          confidence: 0.65, 
          icon: Heart, 
          metricType: 'heart_rate' as const, 
          temporalWindows: createWindows(dbVitals.heartRate ?? 0, 0.65) 
        },
        { 
          label: 'Respiratory Rate', 
          estimatedValue: dbVitals.respiratoryRate ?? 16, 
          unit: 'br/min', 
          confidence: 0.65, 
          icon: Wind, 
          metricType: 'respiratory_rate' as const, 
          temporalWindows: createWindows(dbVitals.respiratoryRate ?? 16, 0.65) 
        },
        { 
          label: 'SpO₂', 
          estimatedValue: dbVitals.spo2 ?? 97, 
          unit: '%', 
          confidence: 0.65, 
          icon: Droplets, 
          metricType: 'spo2' as const, 
          temporalWindows: createWindows(dbVitals.spo2 ?? 97, 0.65) 
        },
        { 
          label: 'Temperature', 
          estimatedValue: dbVitals.temperature ?? 36.5, 
          unit: '°C', 
          confidence: 0.65, 
          icon: Thermometer, 
          metricType: 'temperature' as const, 
          temporalWindows: createWindows(dbVitals.temperature ?? 36.5, 0.65) 
        },
      ];
    }
    
    // PRIORITY 3: Calculate live values from event-based hook
    const liveHrValue = liveVitals?.heartRate?.valueRange
      ? (liveVitals.heartRate.valueRange.min + liveVitals.heartRate.valueRange.max) / 2 
      : 0;
    const liveRrValue = liveVitals?.respiratoryRate?.valueRange 
      ? (liveVitals.respiratoryRate.valueRange.min + liveVitals.respiratoryRate.valueRange.max) / 2 
      : 0;
    
    const hasValidLiveData = liveVitals && !isSuppressed && liveHrValue > 0;
    
    if (hasValidLiveData) {
      return [
        { 
          label: 'Heart Rate', 
          estimatedValue: liveHrValue, 
          unit: 'BPM', 
          confidence: liveVitals.heartRate.confidence, 
          icon: Heart, 
          metricType: 'heart_rate' as const, 
          temporalWindows: createWindows(liveHrValue, liveVitals.heartRate.confidence) 
        },
        { 
          label: 'Respiratory Rate', 
          estimatedValue: (liveVitals.respiratoryRate.valueRange.min + liveVitals.respiratoryRate.valueRange.max) / 2, 
          unit: 'br/min', 
          confidence: liveVitals.respiratoryRate.confidence, 
          icon: Wind, 
          metricType: 'respiratory_rate' as const, 
          temporalWindows: createWindows((liveVitals.respiratoryRate.valueRange.min + liveVitals.respiratoryRate.valueRange.max) / 2, liveVitals.respiratoryRate.confidence) 
        },
        { 
          label: 'SpO₂', 
          estimatedValue: (liveVitals.spo2Proxy.valueRange.min + liveVitals.spo2Proxy.valueRange.max) / 2, 
          unit: '%', 
          confidence: liveVitals.spo2Proxy.confidence, 
          icon: Droplets, 
          metricType: 'spo2' as const, 
          temporalWindows: createWindows((liveVitals.spo2Proxy.valueRange.min + liveVitals.spo2Proxy.valueRange.max) / 2, liveVitals.spo2Proxy.confidence) 
        },
        { 
          label: 'Temperature', 
          estimatedValue: (liveVitals.temperatureProxy.valueRange.min + liveVitals.temperatureProxy.valueRange.max) / 2, 
          unit: '°C', 
          confidence: liveVitals.temperatureProxy.confidence, 
          icon: Thermometer, 
          metricType: 'temperature' as const, 
          temporalWindows: createWindows((liveVitals.temperatureProxy.valueRange.min + liveVitals.temperatureProxy.valueRange.max) / 2, liveVitals.temperatureProxy.confidence) 
        },
      ];
    }
    
    // Fallback to calibration anchors when scan is suppressed or no live data
    const hrValue = getAnchorValue('heart_rate', 0);
    const rrValue = getAnchorValue('respiratory_rate', 0);
    const spo2Value = getAnchorValue('spo2', 0);
    const tempValue = getAnchorValue('temperature', 0);
    
    // If we have anchor values, use them with reduced confidence
    const hasAnyAnchor = hrValue > 0 || rrValue > 0 || spo2Value > 0 || tempValue > 0;
    if (hasAnyAnchor) {
      return [
        { label: 'Heart Rate', estimatedValue: hrValue, unit: 'BPM', confidence: 0.6, icon: Heart, metricType: 'heart_rate' as const, temporalWindows: createWindows(hrValue, 0.6) },
        { label: 'Respiratory Rate', estimatedValue: rrValue || 16, unit: 'br/min', confidence: 0.5, icon: Wind, metricType: 'respiratory_rate' as const, temporalWindows: createWindows(rrValue || 16, 0.5) },
        { label: 'SpO₂', estimatedValue: spo2Value || 97, unit: '%', confidence: 0.5, icon: Droplets, metricType: 'spo2' as const, temporalWindows: createWindows(spo2Value || 97, 0.5) },
        { label: 'Temperature', estimatedValue: tempValue || 36.5, unit: '°C', confidence: 0.4, icon: Thermometer, metricType: 'temperature' as const, temporalWindows: createWindows(tempValue || 36.5, 0.4) },
      ];
    }
    
    return propMetrics || DEFAULT_METRICS;
  }, [storeVitals, dbVitals, liveVitals, isSuppressed, isScanInProgress, propMetrics, getAnchor]);
  
  // Merge live BP data with props/defaults
  // PRIORITY: 1) Zustand store 2) Database fallback 3) Event-based liveVitals 4) Anchors
  // v8.0.0: Show zeros when scan is in progress
  const bloodPressure = useMemo(() => {
    const createWindows = (value: number, confidence: number): TemporalWindow[] => [
      { value, timestamp: new Date(), confidence },
      { value: value * 0.99, timestamp: new Date(Date.now() - 3000), confidence: confidence * 0.95 },
      { value: value * 1.01, timestamp: new Date(Date.now() - 6000), confidence: confidence * 0.9 },
    ];
    
    // v8.0.0: If scan is in progress, show zeros until new results arrive
    if (isScanInProgress) {
      console.log('📊 AcuVitalsPanel: Scan in progress - showing zero BP until results arrive');
      return DEFAULT_BLOOD_PRESSURE;
    }
    
    // PRIORITY 1: Check Zustand store first (aligns with TwinSphere)
    const hasStoreBP = storeVitals && storeVitals.systolicBp && storeVitals.systolicBp > 0;
    
    if (hasStoreBP) {
      console.log('📊 AcuVitalsPanel: Using Zustand store BP data', { 
        systolic: storeVitals.systolicBp, 
        diastolic: storeVitals.diastolicBp 
      });
      return {
        systolic: { 
          label: 'Systolic', 
          estimatedValue: storeVitals.systolicBp ?? 0, 
          unit: 'mmHg', 
          confidence: 0.7, 
          icon: Activity, 
          metricType: 'blood_pressure_systolic' as const, 
          temporalWindows: createWindows(storeVitals.systolicBp ?? 0, 0.7) 
        },
        diastolic: { 
          label: 'Diastolic', 
          estimatedValue: storeVitals.diastolicBp ?? 0, 
          unit: 'mmHg', 
          confidence: 0.7, 
          icon: Activity, 
          metricType: 'blood_pressure_diastolic' as const, 
          temporalWindows: createWindows(storeVitals.diastolicBp ?? 0, 0.7) 
        },
      };
    }
    
    // PRIORITY 2: Check database fallback BP (persisted data after page refresh)
    const hasDbBP = dbVitals && dbVitals.systolicBp && dbVitals.systolicBp > 0;
    
    if (hasDbBP) {
      console.log('📊 AcuVitalsPanel: Using database fallback BP data', { 
        systolic: dbVitals.systolicBp, 
        diastolic: dbVitals.diastolicBp 
      });
      return {
        systolic: { 
          label: 'Systolic', 
          estimatedValue: dbVitals.systolicBp ?? 0, 
          unit: 'mmHg', 
          confidence: 0.65, 
          icon: Activity, 
          metricType: 'blood_pressure_systolic' as const, 
          temporalWindows: createWindows(dbVitals.systolicBp ?? 0, 0.65) 
        },
        diastolic: { 
          label: 'Diastolic', 
          estimatedValue: dbVitals.diastolicBp ?? 0, 
          unit: 'mmHg', 
          confidence: 0.65, 
          icon: Activity, 
          metricType: 'blood_pressure_diastolic' as const, 
          temporalWindows: createWindows(dbVitals.diastolicBp ?? 0, 0.65) 
        },
      };
    }
    
    // PRIORITY 3: Calculate live BP values from event-based hook
    const sysValue = liveVitals?.bloodPressure?.systolic?.valueRange 
      ? (liveVitals.bloodPressure.systolic.valueRange.min + liveVitals.bloodPressure.systolic.valueRange.max) / 2 
      : 0;
    const diaValue = liveVitals?.bloodPressure?.diastolic?.valueRange
      ? (liveVitals.bloodPressure.diastolic.valueRange.min + liveVitals.bloodPressure.diastolic.valueRange.max) / 2 
      : 0;
    
    const hasValidBPData = liveVitals && !isSuppressed && sysValue > 0;
    
    if (hasValidBPData) {
      return {
        systolic: { 
          label: 'Systolic', 
          estimatedValue: sysValue, 
          unit: 'mmHg', 
          confidence: liveVitals.bloodPressure.systolic.confidence, 
          icon: Activity, 
          metricType: 'blood_pressure_systolic' as const, 
          temporalWindows: createWindows(sysValue, liveVitals.bloodPressure.systolic.confidence) 
        },
        diastolic: { 
          label: 'Diastolic', 
          estimatedValue: diaValue, 
          unit: 'mmHg', 
          confidence: liveVitals.bloodPressure.diastolic.confidence, 
          icon: Activity, 
          metricType: 'blood_pressure_diastolic' as const, 
          temporalWindows: createWindows(diaValue, liveVitals.bloodPressure.diastolic.confidence) 
        },
      };
    }
    
    // PRIORITY 4: Fallback to calibration anchors
    const sysAnchor = getAnchorValue('blood_pressure_systolic', 0);
    const diaAnchor = getAnchorValue('blood_pressure_diastolic', 0);
    
    if (sysAnchor > 0 && diaAnchor > 0) {
      return {
        systolic: { label: 'Systolic', estimatedValue: sysAnchor, unit: 'mmHg', confidence: 0.6, icon: Activity, metricType: 'blood_pressure_systolic' as const, temporalWindows: createWindows(sysAnchor, 0.6) },
        diastolic: { label: 'Diastolic', estimatedValue: diaAnchor, unit: 'mmHg', confidence: 0.6, icon: Activity, metricType: 'blood_pressure_diastolic' as const, temporalWindows: createWindows(diaAnchor, 0.6) },
      };
    }
    
    return propBloodPressure || DEFAULT_BLOOD_PRESSURE;
  }, [storeVitals, dbVitals, liveVitals, isSuppressed, isScanInProgress, propBloodPressure, getAnchor]);

  // Calculate risk bands for all metrics with ANCHOR-FIRST logic
  // Priority: 1) Live scan data with confidence, 2) Calibration anchors, 3) Indeterminate
  const riskBandResults = useMemo(() => {
    return metrics.map(metric => {
      const anchor = getAnchor(metric.metricType);
      const isCalibrated = !!anchor;
      
      // Check for valid live scan data (confidence > 0.3 indicates real scan)
      const hasScanData = metric.confidence > 0.3 && metric.estimatedValue > 0;
      
      // If we have valid scan data AND it's calibrated, use scan with ML enhancement
      if (hasScanData) {
        const calculatedRisk = calculateMetricRiskBand(metric);
        return {
          metric,
          riskBand: calculatedRisk,
          isCalibrated,
          isAnchorBased: false,
        };
      }
      
      // ANCHOR-FIRST: If calibrated with anchor data, always display anchor-based values
      if (isCalibrated && anchor) {
        const anchorResult = getAnchorBasedRiskBand(metric.metricType, anchor.anchorValue);
        return {
          metric,
          riskBand: {
            riskBand: (anchor.riskBand as RiskBandLevel) || anchorResult.riskBand,
            valueRange: anchor.valueRange || anchorResult.valueRange,
            confidence: 'Medium' as const,
            temporalStabilityPassed: true,
            clinicalAnchorApplied: true,
          } as RiskBandOutput,
          isCalibrated: true,
          isAnchorBased: true,
        };
      }
      
      // No scan data, no anchor = Show population baseline reference ranges
      const ref = VITAL_REFERENCE_RANGES[metric.metricType];
      return {
        metric,
        riskBand: {
          riskBand: 'Low' as RiskBandLevel, // Population normal = Low risk
          valueRange: ref ? `${ref.range} ${ref.unit}` : 'Awaiting scan',
          confidence: 'Medium' as const,
          temporalStabilityPassed: false,
          clinicalAnchorApplied: false,
        } as RiskBandOutput,
        isCalibrated: false,
        isAnchorBased: false,
        isPopulationBaseline: true, // NEW: Flag for UI display
      };
    });
  }, [metrics, getAnchor]);

  // Calculate BP risk band with ANCHOR-FIRST logic
  // Priority: 1) Live scan data, 2) Calibration anchors, 3) Indeterminate
  const bpData = useMemo(() => {
    if (!bloodPressure) return null;
    
    const sysAnchor = getAnchor('blood_pressure_systolic');
    const diaAnchor = getAnchor('blood_pressure_diastolic');
    const isCalibrated = !!sysAnchor || !!diaAnchor;
    
    // Check for valid scan data (confidence > 0.3 and non-zero value)
    const hasScanData = bloodPressure.systolic.confidence > 0.3 && 
                        bloodPressure.systolic.estimatedValue > 0;
    
    // If we have valid live scan data, calculate risk from scan
    if (hasScanData) {
      const systolicInput: RiskBandInput = {
        estimatedValue: bloodPressure.systolic.estimatedValue,
        temporalWindows: bloodPressure.systolic.temporalWindows || [],
        confidenceScore: bloodPressure.systolic.confidence,
      };
      const diastolicInput: RiskBandInput = {
        estimatedValue: bloodPressure.diastolic.estimatedValue,
        temporalWindows: bloodPressure.diastolic.temporalWindows || [],
        confidenceScore: bloodPressure.diastolic.confidence,
      };
      
      const riskBand = calculateBloodPressureRiskBand(systolicInput, diastolicInput);
      return { riskBand, isCalibrated, isAnchorBased: false };
    }
    
    // ANCHOR-FIRST: If calibrated, ALWAYS display anchor-based values
    if (isCalibrated) {
      // Extract numeric values from anchor for display
      const sysValue = sysAnchor?.anchorValue || 0;
      const diaValue = diaAnchor?.anchorValue || 0;
      
      // Build display range from anchors
      let displayRange = '90-120 / 60-80 mmHg';
      if (sysAnchor && diaAnchor) {
        // Create range around anchor values (±10%)
        const sysMin = Math.round(sysValue * 0.92);
        const sysMax = Math.round(sysValue * 1.08);
        const diaMin = Math.round(diaValue * 0.92);
        const diaMax = Math.round(diaValue * 1.08);
        displayRange = `${sysMin}-${sysMax} / ${diaMin}-${diaMax} mmHg`;
      } else if (sysAnchor?.valueRange || diaAnchor?.valueRange) {
        const sysRange = sysAnchor?.valueRange?.replace(' mmHg', '') || '90-120';
        const diaRange = diaAnchor?.valueRange?.replace(' mmHg', '') || '60-80';
        displayRange = `${sysRange} / ${diaRange} mmHg`;
      }
      
      // Determine risk band from anchor
      const anchorRisk = (sysAnchor?.riskBand || diaAnchor?.riskBand || 'Low') as RiskBandLevel;
      
      return {
        riskBand: {
          combined: {
            riskBand: anchorRisk,
            valueRange: displayRange,
            confidence: 'Medium' as const,
          },
        },
        isCalibrated: true,
        isAnchorBased: true,
      };
    }
    
    // No scan data, no anchor = Show population baseline for BP
    const sysRef = VITAL_REFERENCE_RANGES['blood_pressure_systolic'];
    const diaRef = VITAL_REFERENCE_RANGES['blood_pressure_diastolic'];
    return {
      riskBand: {
        combined: {
          riskBand: 'Low' as RiskBandLevel, // Population normal = Low risk
          valueRange: `${sysRef.range} / ${diaRef.range} mmHg`,
          confidence: 'Medium' as const,
        },
      },
      isCalibrated: false,
      isAnchorBased: false,
      isPopulationBaseline: true,
    };
  }, [bloodPressure, getAnchor]);

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <Heart className="h-5 w-5 text-united-gold" />
            Vital Signs
          </CardTitle>
          {lastScanTimestamp && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{lastScanTimestamp.toLocaleTimeString()}</span>
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Blood Pressure Tile - Enhanced with Physiological Intelligence */}
          {bpData && (
            <BPTileWithIntelligence 
              bpData={bpData}
              bloodPressure={bloodPressure}
              heartRate={metrics.find(m => m.metricType === 'heart_rate')?.estimatedValue || 0}
            />
          )}

          {/* Other Vital Tiles */}
          {riskBandResults.map(({ metric, riskBand, isCalibrated, isPopulationBaseline }) => {
            const Icon = metric.icon;
            const colors = RISK_BAND_COLORS[riskBand.riskBand];
            
            return (
              <div
                key={metric.label}
                className={cn(
                  "rounded-lg border p-3 flex flex-col gap-2",
                  colors.border,
                  colors.bg,
                )}
              >
                {/* Parameter Name */}
                <div className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 text-united-navy dark:text-united-gold" />
                  <span className="text-sm font-medium text-united-navy dark:text-united-gold">
                    {metric.label}
                  </span>
                </div>

                {/* Risk Band Badge */}
                <AcuVitalRiskBandBadge
                  riskBand={riskBand.riskBand}
                  confidence={riskBand.confidence}
                  showConfidence={false}
                />

              {/* Value Band (bounded interval) or Population Range */}
                {(() => {
                  const band = formatValueAsBand(metric.estimatedValue, metric.metricType as MetricType);
                  const anchor = getAnchor(metric.metricType);
                  const spike = detectSpike(metric.estimatedValue, anchor?.anchorValue, metric.metricType as MetricType);
                  return (
                    <AcuVitalAIEstimateTooltip category="vitals" showIndicator>
                      {isPopulationBaseline ? (
                        <span className="text-lg font-semibold text-blue-700 dark:text-blue-300">
                          {VITAL_REFERENCE_RANGES[metric.metricType]?.range || '--'}
                        </span>
                      ) : (
                        <span className="text-xl font-bold text-united-navy dark:text-foreground">
                          {band.display}
                        </span>
                      )}
                      <span className="text-sm text-muted-foreground ml-1">{metric.unit.toLowerCase()}</span>
                      <SpikeBadge spike={spike} className="ml-1" />
                    </AcuVitalAIEstimateTooltip>
                  );
                })()}

                {/* Calibration/Population Status with ML indicator */}
                <div className="flex flex-wrap items-center gap-1">
                  {isPopulationBaseline ? (
                    <Badge
                      variant="outline"
                      className="text-[9px] bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300"
                      title="Based on healthy adult reference ranges. Complete 10 scans to personalize."
                    >
                      <Globe className="h-2.5 w-2.5 mr-0.5" />
                      Population
                    </Badge>
                  ) : (
                    <>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] w-fit",
                          isCalibrated
                            ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {isCalibrated ? 'Calibrated' : 'Not Calibrated'}
                      </Badge>
                      {/* Show ML badge: "ML Active" if calibrated, "ML Inferred" if scan data exists */}
                      {isCalibrated ? (
                        <Badge variant="outline" className="text-[10px] bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-400">
                          ML Active
                        </Badge>
                      ) : metric.confidence > 0 ? (
                        <Badge variant="outline" className="text-[10px] bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/30 dark:text-purple-400">
                          ML Inferred
                        </Badge>
                      ) : null}
                    </>
                  )}
                </div>

                {/* AI Estimate Label */}
                <span className="text-[10px] text-muted-foreground italic">AI Estimate – Not for Diagnostics</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// BP TILE WITH PHYSIOLOGICAL INTELLIGENCE
// ============================================================================

interface BPTileWithIntelligenceProps {
  bpData: any;
  bloodPressure: {
    systolic: VitalMetricInput;
    diastolic: VitalMetricInput;
  };
  heartRate: number;
}

function BPTileWithIntelligence({ bpData, bloodPressure, heartRate }: BPTileWithIntelligenceProps) {
  const { getAnchor } = useUnifiedAnchors();
  const sysAnchor = getAnchor('blood_pressure_systolic');
  const diaAnchor = getAnchor('blood_pressure_diastolic');
  
  // Use Physiological Intelligence for BP analysis
  const { 
    analyze, 
    bpBand, 
    confidence, 
    confidenceRationale,
    isInAdaptation,
    hasInstabilityWarning,
    changeExplanation,
    headline,
    warnings,
    scanCount,
  } = usePhysiologicalIntelligence();
  
  // Analyze whenever BP/HR changes
  useEffect(() => {
    const sbp = bloodPressure.systolic.estimatedValue;
    const dbp = bloodPressure.diastolic.estimatedValue;
    const sqi = bloodPressure.systolic.confidence;
    
    if (sbp > 0 && dbp > 0) {
      analyze(
        sbp, 
        dbp, 
        heartRate, 
        sqi,
        sysAnchor?.anchorValue,
        diaAnchor?.anchorValue
      );
    }
  }, [bloodPressure, heartRate, sysAnchor, diaAnchor, analyze]);
  
  const hasBPBand = bpBand && bloodPressure.systolic.estimatedValue > 0;
  
  const confidenceColor = 
    confidence === 'High' ? 'bg-green-500/10 text-green-600 border-green-500/30' :
    confidence === 'Medium' ? 'bg-amber-500/10 text-amber-600 border-amber-500/30' : 
    'bg-red-500/10 text-red-600 border-red-500/30';
    
  return (
    <div
      className={cn(
        "rounded-lg border p-3 flex flex-col gap-2 col-span-2 sm:col-span-1",
        RISK_BAND_COLORS[bpData.riskBand.combined.riskBand].border,
        RISK_BAND_COLORS[bpData.riskBand.combined.riskBand].bg,
      )}
    >
      {/* Header with Physiological Intelligence Badge */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-united-navy dark:text-united-gold">
          Blood Pressure
        </span>
        {confidence && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge variant="outline" className={cn("text-[9px] cursor-help", confidenceColor)}>
                <Brain className="h-2.5 w-2.5 mr-0.5" />
                {confidence}
              </Badge>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p className="font-medium text-xs mb-1">Physiological Confidence</p>
              {confidenceRationale.map((r, i) => (
                <p key={i} className="text-xs text-muted-foreground">• {r}</p>
              ))}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
      
      <AcuVitalRiskBandBadge
        riskBand={bpData.riskBand.combined.riskBand}
        confidence={bpData.riskBand.combined.confidence}
        showConfidence={false}
      />
      
      {/* BP Display - ADAPTIVE BAND per Master Prompt */}
      <AcuVitalAIEstimateTooltip category="vitals" showIndicator>
        {(bpData as any).isPopulationBaseline ? (
          <span className="text-lg font-semibold text-blue-700 dark:text-blue-300">
            {VITAL_REFERENCE_RANGES['blood_pressure_systolic']?.range}/{VITAL_REFERENCE_RANGES['blood_pressure_diastolic']?.range}
          </span>
        ) : hasBPBand ? (
          (() => {
            const sbpBand = formatValueAsBand(bpBand.systolic.pointEstimate, 'blood_pressure_systolic');
            const dbpBand = formatValueAsBand(bpBand.diastolic.pointEstimate, 'blood_pressure_diastolic');
            const sbpSpike = detectSpike(bpBand.systolic.pointEstimate, sysAnchor?.anchorValue, 'blood_pressure_systolic');
            const dbpSpike = detectSpike(bpBand.diastolic.pointEstimate, diaAnchor?.anchorValue, 'blood_pressure_diastolic');
            return (
              <div className="flex flex-col">
                <div className="flex items-baseline gap-1 flex-wrap">
                  <span className="text-xl font-bold text-red-600">{bpBand.systolic.bandMin}–{bpBand.systolic.bandMax}</span>
                  <span className="text-muted-foreground">/</span>
                  <span className="text-xl font-bold text-blue-600">{bpBand.diastolic.bandMin}–{bpBand.diastolic.bandMax}</span>
                  <span className="text-sm text-muted-foreground ml-1">mmHg</span>
                  <SpikeBadge spike={sbpSpike} className="ml-1" />
                  <SpikeBadge spike={dbpSpike} className="ml-0.5" />
                </div>
              </div>
            );
          })()
        ) : (
          (() => {
            const fallbackSbp = formatValueAsBand(bloodPressure.systolic.estimatedValue, 'blood_pressure_systolic');
            const fallbackDbp = formatValueAsBand(bloodPressure.diastolic.estimatedValue, 'blood_pressure_diastolic');
            return (
              <>
                <span className="text-xl font-bold text-united-navy dark:text-foreground">
                  {fallbackSbp.display}/{fallbackDbp.display}
                </span>
                <span className="text-sm text-muted-foreground ml-1">mmHg</span>
              </>
            );
          })()
        )}
      </AcuVitalAIEstimateTooltip>
      
      {/* Visual Band Indicator */}
      {hasBPBand && (
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10px]">
            <span className="text-muted-foreground w-8">SBP</span>
            <span className="text-[9px] text-muted-foreground">{bpBand.systolic.bandMin}</span>
            <div className="relative flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="absolute h-full bg-red-200 dark:bg-red-900/30 rounded-full"
                style={{ left: '0%', width: '100%' }}
              />
              <div 
                className="absolute h-full w-1.5 bg-red-600 rounded-full"
                style={{ 
                  left: `${Math.min(95, Math.max(5, ((bpBand.systolic.pointEstimate - bpBand.systolic.bandMin) / (bpBand.systolic.bandMax - bpBand.systolic.bandMin)) * 100))}%`,
                  transform: 'translateX(-50%)'
                }}
              />
            </div>
            <span className="text-[9px] text-muted-foreground">{bpBand.systolic.bandMax}</span>
          </div>
          <div className="flex items-center gap-2 text-[10px]">
            <span className="text-muted-foreground w-8">DBP</span>
            <span className="text-[9px] text-muted-foreground">{bpBand.diastolic.bandMin}</span>
            <div className="relative flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="absolute h-full bg-blue-200 dark:bg-blue-900/30 rounded-full"
                style={{ left: '0%', width: '100%' }}
              />
              <div 
                className="absolute h-full w-1.5 bg-blue-600 rounded-full"
                style={{ 
                  left: `${Math.min(95, Math.max(5, ((bpBand.diastolic.pointEstimate - bpBand.diastolic.bandMin) / (bpBand.diastolic.bandMax - bpBand.diastolic.bandMin)) * 100))}%`,
                  transform: 'translateX(-50%)'
                }}
              />
            </div>
            <span className="text-[9px] text-muted-foreground">{bpBand.diastolic.bandMax}</span>
          </div>
        </div>
      )}
      
      {/* Intelligence Indicators */}
      <div className="flex flex-wrap items-center gap-1">
        {(bpData as any).isPopulationBaseline ? (
          <Badge
            variant="outline"
            className="text-[9px] bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300"
          >
            <Globe className="h-2.5 w-2.5 mr-0.5" />
            Population
          </Badge>
        ) : (
          <>
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] w-fit",
                bpData.isCalibrated
                  ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {bpData.isCalibrated ? 'Calibrated' : 'Not Calibrated'}
            </Badge>
            {bpData.isCalibrated ? (
              <Badge variant="outline" className="text-[10px] bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-400">
                ML Active
              </Badge>
            ) : bloodPressure.systolic.confidence > 0 ? (
              <Badge variant="outline" className="text-[10px] bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/30 dark:text-purple-400">
                ML Inferred
              </Badge>
            ) : null}
            
            {/* Adaptation Window indicator */}
            {isInAdaptation && (
              <Badge variant="outline" className="text-[9px] bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/30 dark:text-amber-400">
                Adapting
              </Badge>
            )}
            
            {/* Early Instability Warning */}
            {hasInstabilityWarning && (
              <Badge variant="outline" className="text-[9px] bg-amber-100 text-amber-700 border-amber-300">
                <TrendingUp className="h-2.5 w-2.5 mr-0.5" />
                Trend
              </Badge>
            )}
          </>
        )}
      </div>
      
      {/* Change Explanation (if significant) */}
      {changeExplanation?.isSignificant && (
        <div className="text-[10px] text-muted-foreground bg-muted/50 rounded p-1.5">
          <span className="font-medium">Why changed:</span> {changeExplanation.explanation}
        </div>
      )}
      
      {/* Warning if present */}
      {warnings.length > 0 && (
        <div className="text-[10px] text-amber-600 dark:text-amber-400">
          ⚠ {warnings[0]}
        </div>
      )}
      
      <span className="text-[10px] text-muted-foreground italic">AI Estimate – Not for Diagnostics</span>
    </div>
  );
}

export default AcuVitalsPanel;
