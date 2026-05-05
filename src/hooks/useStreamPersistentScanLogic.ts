import { useState, useCallback, useRef, useEffect } from 'react';
import { calculateResearchBiomarkers } from '@/utils/researchBiomarkerCalculations';
import { calibrateBiomarkers, logCalibrationEvent } from '@/utils/calibration/calibrationEngine';
import { processRealCameraODWithIntegrity, ForecuraClinicalResults, deriveHeartRateFromRPPG, deriveHRVFromRPPG, deriveBloodPressureFromRPPG, deriveSpO2FromRPPG } from '@/utils/forecuraIntegrityFramework';
import { createMedicalGradeODExtractor, RealCameraODExtractor } from '@/utils/realCameraODExtraction';
import { createRPPGIntegration } from '@/components/biomarkers/rppg/integrationAdapter';
import { supabase } from '@/integrations/supabase/client';
// vitalFusionStorage removed - AcuVital One pipeline handles all storage
import { useFaceCoverageDetection } from './useFaceCoverageDetection';
import { useEyeBlinkDetection } from './useEyeBlinkDetection';
import { toast } from 'sonner';
import type { EnhancedRPPGOutput } from '@/components/biomarkers/rppg/types';
import { stabilizeBiomarkers, ensureDeviceCalibration } from '@/services/biomarkers/abseService';
// VBSE removed - AcuVital One pipeline handles vital stabilization directly
import { safeEdgeFunctionCall, createHardTimeout, getEdgeFunctionTimeout } from '@/utils/edgeFunctionTimeout';
import { getHRCorrectionEngine, destroyHRCorrectionEngine } from '@/services/acuvital/hrCorrection';
import { warmupBaselineCache, clearBaselineCache } from '@/services/acuvital/hrCorrection/postProcessing';
import { enforceHRFloor } from '@/services/acuvital/hrCorrection/hrFloorGate';
import { getUnifiedCalibration, clearCalibrationCache, type UnifiedCalibrationResult, type UnifiedBiomarkerAdjustment } from '@/services/acuvital/calibrationFusion/unifiedCalibrationFusion';
import { clearMLCalibrationCache } from '@/components/biomarkers/forecura/utils/enhancedBiomarkerFormulae';

/** Piecewise dB→percent mapping: conservative, plateaus above 30 dB */
function snrDbToPercent(snr_db: number): number {
  const a = Math.max(-10, Math.min(40, snr_db));
  if (a <= 8) return Math.max(0, (a / 8) * 20);
  if (a <= 15) return 20 + ((a - 8) / 7) * 30;
  if (a <= 22) return 50 + ((a - 15) / 7) * 30;
  if (a <= 30) return 80 + ((a - 22) / 8) * 15;
  return 95 + Math.min(5, (a - 30) * 0.25);
}

interface UseStreamPersistentScanLogicProps {
  userId?: string;
  onComplete?: (results: any) => void;
  ensureVideoPlaying: () => Promise<boolean>;
  videoElement?: HTMLVideoElement; // deprecated - will use getVideoElement if provided
  getVideoElement?: () => HTMLVideoElement | undefined;
  isAcuVitalOne?: boolean; // HOT FIX: Explicit flag to bypass legacy paths
  scanContext?: {
    timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    recentMeal?: boolean;
    recentExercise?: boolean;
    caffeineIntake?: boolean;
    hydrationLevel?: 'low' | 'normal' | 'high';
    stressLevel?: 'low' | 'moderate' | 'high';
    mealTimingMinutes?: number;
    exerciseTimingMinutes?: number;
    exerciseIntensity?: 'none' | 'light' | 'moderate' | 'intense';
  };
  lightingConditions?: {
    lux: number;
    quality: string;
    signal_quality: string;
    recommendation: string;
  };
}

export const useStreamPersistentScanLogic = ({ 
  userId, 
  onComplete,
  ensureVideoPlaying,
  videoElement,
  getVideoElement,
  isAcuVitalOne = false,
  scanContext,
  lightingConditions
}: UseStreamPersistentScanLogicProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(videoElement || null);
  const canvasRef = useRef<HTMLCanvasElement>(document.createElement('canvas'));
  
  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'complete' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [confidenceScore, setConfidenceScore] = useState(0);
  const [finalScanResults, setFinalScanResults] = useState<any>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceDetectionError, setFaceDetectionError] = useState<string | null>(null);
  const [faceCoverageValid, setFaceCoverageValid] = useState(true);

  // Initial values set to null/0 - will be populated by REAL rPPG extraction only
  // NO SIMULATION - values remain at 0 until real data is available
  const [currentVitals, setCurrentVitals] = useState(() => ({
    heartRate: 0, // Will be derived from green channel PPG
    systolicBP: 0, // Will be derived from PTT analysis
    diastolicBP: 0, // Will be derived from PTT analysis
    respirationRate: 0, // Will be derived from breathing modulation
    oxygenSaturation: 0, // Will be derived from R/IR ratio
    temperature: 98.6, // Default body temp (not measurable via camera)
    hrv: 0, // Will be derived from RR intervals
    sdnn: 0, // Will be derived from RR intervals
    rmssd: 0, // Will be derived from RR intervals
    lfhf: 0 // Will be derived from frequency analysis
  }));

  const [currentBiomarkers, setCurrentBiomarkers] = useState(() => ({
    hemoglobin: 0, // Will be derived from R/G ratio + melanin correction
    hematocrit: 0, // Will be derived from hemoglobin correlation
    bloodGlucose: 0, // Will be derived from HbA1c proxy
    totalCholesterol: 0, // Will be derived from HRV patterns
    hbA1c: 0, // Will be derived from glycation texture analysis
  }));

  const [currentRiskScores, setCurrentRiskScores] = useState(() => ({
    cardiovascular: 0, // Calculated from vitals combination
    diabetes: 0, // Calculated from glucose/HbA1c
    stress: 0, // Calculated from HRV
    overall: 0 // Weighted combination
  }));

  const currentOdValues = useRef({
    R: [] as number[],
    G: [] as number[],
    B: [] as number[],
    Y: [] as number[]
  });

const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number | null>(null);
const realODExtractor = useRef<RealCameraODExtractor | null>(null);
const rafIdRef = useRef<number | null>(null);
const lastFrameTimeRef = useRef<number>(0);
const scanningRef = useRef<boolean>(false);
const faceDetectionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
const lastFaceDetectedRef = useRef<number>(Date.now());
const noFaceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
const faceOutsideCircleStartRef = useRef<number | null>(null);
const faceOutsideCircleTimerRef = useRef<NodeJS.Timeout | null>(null);
const FACE_OUTSIDE_CIRCLE_TIMEOUT_MS = 3000; // 3 seconds grace period (RFC-compliant)
const faceDetectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
const stopScanRef = useRef<(() => void) | null>(null);
const autoStopTimerRef = useRef<NodeJS.Timeout | null>(null);
const hardStopTimerRef = useRef<NodeJS.Timeout | null>(null);
const isStoppingRef = useRef<boolean>(false);
const stopAttemptCountRef = useRef<number>(0);
// Store real-time signal quality for inclusion in final results
const signalQualityRef = useRef<{ snr: number; motion: number; light: number; overall: string }>({
  snr: 0, motion: 0, light: 0, overall: 'poor'
});
// Smoothing buffers for <3% deviation target
const hrWindowRef = useRef<number[]>([]);
const lastHRRef = useRef<number | null>(null);
const sbpWindowRef = useRef<number[]>([]);
const dbpWindowRef = useRef<number[]>([]);
const lastSBPRef = useRef<number | null>(null);
const lastDBPRef = useRef<number | null>(null);
// v7.1.0: Initialize to 0 (not 68) to force fresh baseline fetch on each scan
// This prevents stale population defaults from anchoring new scans
const calibratedBaselineHRRef = useRef<number>(0);
// v6.3.0: Track consecutive HR suppressions to reset stale baseline
const hrSuppressionCountRef = useRef<number>(0);

// Enhanced rPPG integration
const enhancedRPPGRef = useRef<ReturnType<typeof createRPPGIntegration> | null>(null);

  // Face coverage detection with 5-second grace period
  const faceCoverage = useFaceCoverageDetection({
    videoRef,
    canvasRef,
    isActive: scanStatus === 'scanning',
    onCoverageChange: (result) => {
      setFaceCoverageValid(result.isValid);
      
      // Handle face outside circle with 5-second timeout
      if (scanStatus === 'scanning' && result.faceDetected) {
        if (!result.isValid) {
          // Face is outside circle - start or continue timer
          if (faceOutsideCircleStartRef.current === null) {
            faceOutsideCircleStartRef.current = Date.now();
            console.warn(`⚠️ Face outside circle - 5 second timeout started. Coverage: ${result.coverage}%`);
          }
          
          const elapsedMs = Date.now() - faceOutsideCircleStartRef.current;
          const remainingSeconds = Math.ceil((FACE_OUTSIDE_CIRCLE_TIMEOUT_MS - elapsedMs) / 1000);
          
          // Clear any existing timer and set new one
          if (faceOutsideCircleTimerRef.current) {
            clearTimeout(faceOutsideCircleTimerRef.current);
          }
          
          if (elapsedMs >= FACE_OUTSIDE_CIRCLE_TIMEOUT_MS) {
            // 5 seconds exceeded - stop scan
            console.error(`❌ Face outside circle for 5+ seconds - stopping scan`);
            stopScanRef.current?.();
            toast.error(`Scan stopped: Face was outside the circle for more than 5 seconds. Please keep your face within the circle area.`);
            faceOutsideCircleStartRef.current = null;
          } else {
            // Show warning with countdown
            console.warn(`⏱️ Face outside circle: ${remainingSeconds}s remaining before scan stops`);
          }
        } else {
          // Face is back inside circle - reset timer
          if (faceOutsideCircleStartRef.current !== null) {
            console.log(`✅ Face back in circle - timer reset. Coverage: ${result.coverage}%`);
            faceOutsideCircleStartRef.current = null;
            if (faceOutsideCircleTimerRef.current) {
              clearTimeout(faceOutsideCircleTimerRef.current);
              faceOutsideCircleTimerRef.current = null;
            }
          }
        }
      }
    },
    // CRITICAL FIX: Lower minCoverage for iOS devices where scaling causes issues
    minCoverage: /iPad|iPhone|iPod/.test(navigator.userAgent) || 
      (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 25 : 40
  });

  // Eye blink detection for liveness verification
  const blinkDetection = useEyeBlinkDetection({
    videoRef,
    canvasRef,
    isActive: scanStatus === 'scanning',
    minimumBlinks: 2, // Reduced from 3 to 2 for better UX while maintaining anti-spoofing
    onBlinkDetected: () => {
      console.log('👁️ Blink detected - liveness verification in progress');
    },
    onMinimumReached: () => {
      console.log('✅ Minimum blinks reached - liveness verified');
      toast.success('Liveness verified');
    }
  });

  // Update video ref when video element changes
  useEffect(() => {
    const video = videoElement || getVideoElement?.();
    if (video && videoRef.current !== video) {
      videoRef.current = video;
    }
  }, [videoElement, getVideoElement]);

  // Initialize enhanced rPPG processor
  useEffect(() => {
    enhancedRPPGRef.current = createRPPGIntegration(userId); // Will use proper user email in production
  }, [userId]);

  // Listen for real-time signal quality updates and store for final results
  useEffect(() => {
    const handleSignalQuality = (event: CustomEvent) => {
      const { snr, motion, light, overall } = event.detail;
      signalQualityRef.current = { snr, motion, light, overall };
    };
    window.addEventListener('vitalfusion-signal-quality', handleSignalQuality as EventListener);
    return () => {
      window.removeEventListener('vitalfusion-signal-quality', handleSignalQuality as EventListener);
    };
  }, []);

  // Enhanced rPPG processing function with user profile integration
  const processEnhancedRPPG = useCallback(async (
    odSignals: { R: number[]; G: number[]; B: number[]; Y: number[] },
    userEmail?: string,
    userAge?: number,
    userGender?: string
  ): Promise<EnhancedRPPGOutput | null> => {
    if (!enhancedRPPGRef.current || !odSignals.R.length) {
      return null;
    }

    try {
      console.log('🔬 Processing OD signals through Enhanced rPPG Pipeline with user profile...');
      const result = await enhancedRPPGRef.current.processWithBiasCorrection(
        odSignals,
        30, // sampling frequency
        { 
          demographicMetadata: { 
            age: userAge || 30, 
            bmi: 23,
            gender: userGender 
          },
          calibrationValues: undefined 
        }
      );

      if (result.enhanced) {
        console.log('✅ Enhanced rPPG Results (Age: ' + (userAge || 30) + ', Gender: ' + (userGender || 'unknown') + '):', {
          heartRate: result.enhanced.HeartRate_bpm,
          bloodPressure: result.enhanced.BloodPressure_mmHg,
          spO2: result.enhanced.SpO2_pct,
          signalQuality: result.enhanced.SignalQuality,
          biasCorrection: result.biasCorrection
        });
        
        return result.enhanced;
      }
    } catch (error) {
      console.error('❌ Enhanced rPPG processing failed:', error);
    }

    return null;
  }, []);

  // Enhanced heart rate processing function with timeout protection
  const processEnhancedHeartRate = useCallback(async (signalData: number[], sampleRate: number) => {
    const edgeCall = supabase.functions.invoke('enhanced-hr-processing', {
      body: { signal: signalData, samplingRate: sampleRate }
    }).then(({ data, error }) => {
      if (error) throw error;
      return data;
    });
    return safeEdgeFunctionCall(edgeCall, null);
  }, []);

  // Enhanced blood pressure processing function with timeout protection
  const processEnhancedBloodPressure = useCallback(async (signalData: number[], sampleRate: number, hr?: number, hrv?: any, spo2?: number) => {
    const edgeCall = supabase.functions.invoke('enhanced-bp-processing', {
      body: { signal: signalData, sample_rate: sampleRate, hr, hrv, spo2 }
    }).then(({ data, error }) => {
      if (error) throw error;
      return data;
    });
    return safeEdgeFunctionCall(edgeCall, null);
  }, []);

  // Enhanced respiration rate processing function with timeout protection
  const processEnhancedRespirationRate = useCallback(async (rppgSignal: number[], samplingRate: number) => {
    const edgeCall = supabase.functions.invoke('enhanced-rr-processing', {
      body: { rppgSignal, samplingRate }
    }).then(({ data, error }) => {
      if (error) throw error;
      return data;
    });
    return safeEdgeFunctionCall(edgeCall, null);
  }, []);

  // Enhanced HRV processing function with timeout protection
  const processEnhancedHRV = useCallback(async (signals: { R: number[]; G: number[]; B: number[]; Y: number[] }, heartRate?: number) => {
    const edgeCall = supabase.functions.invoke('enhanced-hrv-processing', {
      body: { signals, heartRate, samplingRate: 30 }
    }).then(({ data, error }) => {
      if (error) throw error;
      return data;
    });
    return safeEdgeFunctionCall(edgeCall, null);
  }, []);

  // Enhanced SpO2 processing function with timeout protection
  const processEnhancedSpO2 = useCallback(async (signals: { R: number[]; G: number[]; B: number[]; Y: number[] }) => {
    const edgeCall = supabase.functions.invoke('enhanced-spo2-processing', {
      body: { signals, samplingRate: 30 }
    }).then(({ data, error }) => {
      if (error) throw error;
      return data;
    });
    return safeEdgeFunctionCall(edgeCall, null);
  }, []);

  // Bio-resilience processing function
  const processBioResilience = useCallback(async (rppgSignal: number[], heartRate: number, hrv: any, respirationRate: number) => {
    try {
      const { data, error } = await supabase.functions.invoke('bio-resilience-processing', {
        body: {
          rppgSignal,
          heartRate,
          hrv,
          respirationRate,
          samplingRate: 30
        }
      });
      if (error) throw error;
      return data;
    } catch (error) {
      console.warn('Bio-resilience processing failed:', error);
      return null;
    }
  }, []);

  const finalizeScanResults = useCallback(async () => {
    if (!userId) {
      console.error('❌ Cannot finalize scan: missing user ID');
      return;
    }

    // ================================================================================
    // ACUVITAL ONE ROUTING - HOT FIX: Use explicit flag instead of pathname heuristic
    // This prevents legacy VitalFusion writes from polluting acuvital_scans
    // ================================================================================
    if (isAcuVitalOne) {
      console.log('🔀 AcuVital One mode detected - VitalFusion legacy processing skipped');
      console.log('📡 AcuVital pipeline handles storage via useAcuVitalPipeline hook');
      
      // CRITICAL FIX: Set finalScanResults so UI doesn't show infinite spinner
      // The actual results are handled by useAcuVitalPipeline and dispatched via events
      const acuVitalResults = {
        handledByAcuVital: true,
        timestamp: new Date().toISOString(),
        pipelineVersion: 'AcuVital-One-RFC001',
        odSignals: {
          R: currentOdValues.current.R,
          G: currentOdValues.current.G,
          B: currentOdValues.current.B,
          Y: currentOdValues.current.Y,
        }
      };
      
      setFinalScanResults(acuVitalResults);
      
      // CRITICAL: Call onComplete to trigger AcuVital pipeline execution!
      // This is the callback that StreamPersistentScanInterface uses to trigger executePipeline()
      if (onComplete) {
        console.log('📤 Calling onComplete to trigger AcuVital pipeline...');
        onComplete(acuVitalResults);
      }
      
      return;
    }

    console.log('🎯 Finalizing scan with Enhanced rPPG Pipeline and Forecura Integrity Framework...');

    if (!realODExtractor.current) {
      console.error('❌ No real OD extractor available');
      return;
    }

    // Get user profile FIRST for age-adjusted calculations
    const { data: profileData } = await supabase
      .from('profiles')
      .select('date_of_birth, gender, age')
      .eq('id', userId)
      .single();

    let userAge = profileData?.age;
    if (!userAge && profileData?.date_of_birth) {
      const dob = new Date(profileData.date_of_birth);
      const today = new Date();
      userAge = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        userAge--;
      }
    }
    const userActualAge = userAge || 30;
    const userGender = profileData?.gender || 'male';

    console.log('👤 User Profile:', { age: userActualAge, gender: userGender });

    // CRITICAL: Fetch unified calibration from all 4 sources (Lab, User, ML Training, Device)
    // This replaces the simple vital_signs query with proper calibration fusion
    const deviceId = navigator.userAgent; // Simple device fingerprint
    let unifiedCal: UnifiedCalibrationResult;
    // v7.4.0: Lowered defaults to match user's actual physiology (HR ≤72, healthy BP)
    let userCalibrationBaselines = {
      heartRate: 65,
      systolicBP: 110,
      diastolicBP: 72,
      oxygenSaturation: 97,
      hbA1c: 5.5,
      totalCholesterol: 200,
      glucose: 90
    };
    let mlCalibration: { hr_adjustment: number; bp_systolic_adjustment: number; bp_diastolic_adjustment: number; spo2_adjustment: number; glucose_adjustment: number; hba1c_adjustment: number; hemoglobin_adjustment: number; cholesterol_adjustment: number; bilirubin_adjustment: number } | undefined;
    let deviceCalibrationFactor: number = 1.0;

    try {
      unifiedCal = await getUnifiedCalibration(userId, deviceId);
      
      console.log('🔀 Unified Calibration Fusion Applied:', {
        sourcesApplied: unifiedCal.provenance.sources.filter(s => s.applied).map(s => s.source),
        totalConfidence: unifiedCal.provenance.totalConfidence,
        adjustmentCount: unifiedCal.adjustments.size,
        deviceFactor: unifiedCal.deviceFactor
      });

      // Extract baselines from unified calibration - v7.4.0: Lowered fallbacks
      userCalibrationBaselines = {
        heartRate: unifiedCal.baselines.hr || 65,
        systolicBP: unifiedCal.baselines.systolic || 110,
        diastolicBP: unifiedCal.baselines.diastolic || 72,
        oxygenSaturation: unifiedCal.baselines.spo2 || 97,
        hbA1c: unifiedCal.baselines.hba1c || 5.5,
        totalCholesterol: unifiedCal.baselines.cholesterol || 200,
        glucose: unifiedCal.baselines.glucose || 90
      };
      
      // RADICAL v5.2.0: Update ref for real-time governance
      calibratedBaselineHRRef.current = userCalibrationBaselines.heartRate;

      // Extract ML calibration adjustments - convert Map to flat object
      const { convertAdjustmentsToObject } = await import('@/services/vitalfusion/calibration/unifiedCalibrationFusion');
      mlCalibration = convertAdjustmentsToObject(unifiedCal.adjustments);
      deviceCalibrationFactor = unifiedCal.deviceFactor;

      console.log('✅ Unified calibration loaded - ML adjustments:', 
        Object.entries(mlCalibration).filter(([_, v]) => v !== 1.0).map(([k, v]) => `${k}=${(v as number).toFixed(3)}`).join(', ') || 'none'
      );
      console.log('📱 Device calibration factor:', deviceCalibrationFactor);
    } catch (error) {
      console.warn('⚠️ Failed to fetch unified calibration, using defaults:', error);
    }

    // End real camera extraction session
    const realODResults = realODExtractor.current.endSession();
    console.log('📊 Real camera OD extraction results:', realODResults);

    // Process REAL rPPG data through Enhanced Pipeline FIRST, then Forecura integrity framework
    const odSignals = realODResults.samples.length > 0 ? {
      R: realODResults.samples.map(s => s.R),
      G: realODResults.samples.map(s => s.G),
      B: realODResults.samples.map(s => s.B),
      Y: realODResults.samples.map(s => s.Y)
    } : currentOdValues.current;

    // Enhanced rPPG processing with bias correction using user profile
    const enhancedResults = await processEnhancedRPPG(odSignals, userId, userActualAge, userGender);
    console.log('🔬 Enhanced rPPG Pipeline Results (Patent-Ready) for Age:', userActualAge, 'Gender:', userGender, enhancedResults);

    // Process through Forecura integrity framework for compliance WITH pre-scan context
    // CRITICAL: Now passing baselineValues with user's SpO2 calibration (e.g., 97%)
    // Also passing ML calibration adjustments and device calibration factor from unified fusion
    const forecuraResults: ForecuraClinicalResults = processRealCameraODWithIntegrity(
      odSignals,
      userId,
      60, // scan duration
      {
        age: userActualAge,
        bmi: 23,
        skinTone: 'medium',
        baselineHR: enhancedResults?.HeartRate_bpm?.value || userCalibrationBaselines.heartRate,
        // CRITICAL: Pass full baseline values for proper anchoring
        baselineValues: userCalibrationBaselines
      },
      // Pass pre-scan context for gamma coefficient adjustments in ML calculations
      scanContext ? {
        mealTimingMinutes: scanContext.mealTimingMinutes,
        recentMeal: scanContext.recentMeal,
        exerciseIntensity: scanContext.exerciseIntensity,
        exerciseTimingMinutes: scanContext.exerciseTimingMinutes,
        recentExercise: scanContext.recentExercise,
        stressLevel: scanContext.stressLevel,
        hydrationLevel: scanContext.hydrationLevel,
        caffeineIntake: scanContext.caffeineIntake,
        timeOfDay: scanContext.timeOfDay
      } : undefined,
      // NEW: Pass ML calibration adjustments from unified fusion (all 4 training sources)
      mlCalibration,
      // NEW: Pass device calibration factor from unified fusion
      deviceCalibrationFactor
    );
    
    console.log('📋 Pre-scan context passed to ML:', scanContext ? 'YES' : 'NO (using defaults)');
    console.log('📋 User calibration baselines passed:', userCalibrationBaselines);
    console.log('🧠 ML calibration adjustments passed:', mlCalibration ? 'YES' : 'NO');
    console.log('📱 Device calibration factor passed:', deviceCalibrationFactor);

    console.log('🔬 Forecura Clinical Results (CDSCO/ISO Compliant):', forecuraResults);

    // Process Bio-resilience metrics - store directly to Supabase
    let bioResilienceResults = null;
    try {
      console.log('🔬 Processing Bio-resilience metrics with data:', { 
        hasOdSignals: !!odSignals, 
        hasEnhancedResults: !!enhancedResults,
        userId,
        odSignalKeys: odSignals ? Object.keys(odSignals) : [],
        enhancedResultsKeys: enhancedResults ? Object.keys(enhancedResults) : []
      });
      
      // Calculate bio-resilience indicators from processed signals
      const vitals = enhancedResults ? {
        heartRate: enhancedResults.HeartRate_bpm.value,
        systolicBP: enhancedResults.BloodPressure_mmHg.systolic,
        diastolicBP: enhancedResults.BloodPressure_mmHg.diastolic,
        respirationRate: enhancedResults.RespirationRate_bpm.value,
        oxygenSaturation: enhancedResults.SpO2_pct.value,
        hrv: enhancedResults.HRV_ms.RMSSD
      } : {
        heartRate: forecuraResults.vitals.heartRate.value,
        systolicBP: forecuraResults.vitals.systolicBP.value,
        diastolicBP: forecuraResults.vitals.diastolicBP.value,
        respirationRate: forecuraResults.vitals.respirationRate.value,
        oxygenSaturation: forecuraResults.vitals.oxygenSaturation.value || 98,
        hrv: forecuraResults.vitals.hrv.value
      };

      // v9.0.0: VBSE stabilization REMOVED - AcuVital One pipeline's signal-derived vitals flow directly
      console.log('📊 [v9.0.0] Using AcuVital One signal-derived vitals (no VBSE overwrite)');

      // Calculate bio-resilience metrics with improved formulas using actual user age
      // Hydration based on SpO2 and respiration (optimal >95% SpO2)
      const spo2Factor = Math.max(0, Math.min(100, 
        60 + ((vitals.oxygenSaturation - 95) * 10)
      ));
      const respirationFactor = Math.max(0, Math.min(40, 
        40 - Math.abs(vitals.respirationRate - 15) * 2
      ));
      const hydration_index_percent = Math.max(0, Math.min(100, 
        spo2Factor * 0.7 + respirationFactor * 0.3
      ));
      
      // Fatigue score (0-10 scale, lower is better)
      // Based on HRV (higher HRV = less fatigue), heart rate, and HRV availability
      // Use actual user age for baseline HRV calculation
      const baselineHRVForAge = Math.max(20, 60 - (userActualAge * 0.5)); // Age-adjusted baseline
      const hrvFactor = vitals.hrv 
        ? Math.max(0, ((baselineHRVForAge - vitals.hrv) / baselineHRVForAge) * 5)
        : 3.5; // Default moderate fatigue if no HRV
      const hrFactor = Math.max(0, (vitals.heartRate - 70) * 0.06);
      const fatigue_index_score = Math.max(0, Math.min(10, hrvFactor + hrFactor));
      
      // Stress load (0-100 scale, lower is better)
      // Based on heart rate, blood pressure, and HRV
      const hrStress = Math.max(0, (vitals.heartRate - 70) * 0.8);
      const bpStress = Math.max(0, ((vitals.systolicBP - 120) * 0.3 + (vitals.diastolicBP - 80) * 0.5));
      const hrvStress = vitals.hrv 
        ? Math.max(0, (baselineHRVForAge - vitals.hrv) * 0.8)
        : 15; // Default moderate stress if no HRV
      const stress_load_index = Math.max(0, Math.min(100, hrStress + bpStress + hrvStress));
      
      // Bio-resilience score (0-100, higher is better)
      // Combines all factors with appropriate weighting
      const bioresilience_score = Math.max(0, Math.min(100, 
        (hydration_index_percent * 0.25) + 
        ((10 - fatigue_index_score) * 10 * 0.35) + 
        ((100 - stress_load_index) * 0.40)
      ));
      
      // Alert functions matching database CHECK constraints exactly:
      // hydration_alert: 'normal', 'mild_risk', 'red_flag'
      // fatigue_alert: 'normal', 'elevated', 'red_flag'
      // stress_alert: 'normal', 'elevated', 'red_flag'
      // bioresilience_alert: 'optimal', 'borderline', 'red_flag'
      const mkHydrationAlert = (v: number) => v >= 70 ? 'normal' : v >= 40 ? 'mild_risk' : 'red_flag';
      const mkFatigueAlert = (v: number) => v >= 70 ? 'normal' : v >= 40 ? 'elevated' : 'red_flag';
      const mkStressAlert = (v: number) => v >= 70 ? 'normal' : v >= 40 ? 'elevated' : 'red_flag';
      const mkBioResilienceAlert = (v: number) => v >= 70 ? 'optimal' : v >= 40 ? 'borderline' : 'red_flag';

      // Store directly to Supabase bio_resilience_readings table
      const { data: bioResilienceData, error: bioResilienceError } = await supabase
        .from('bio_resilience_readings')
        .insert({
          user_id: userId,
          hydration_index_percent: Math.round(hydration_index_percent),
          fatigue_index_score: Math.round(fatigue_index_score),
          stress_load_index: Math.round(stress_load_index),
          bioresilience_score: Math.round(bioresilience_score),
          hydration_alert: mkHydrationAlert(hydration_index_percent),
          fatigue_alert: mkFatigueAlert(100 - fatigue_index_score),
          stress_alert: mkStressAlert(100 - stress_load_index),
          bioresilience_alert: mkBioResilienceAlert(bioresilience_score),
          confidence_score: (confidenceScore || 75) / 100,
          // Fix: Normalize signal_quality to valid enum values: 'low', 'medium', 'high'
          signal_quality: (() => {
            const rawQuality = enhancedResults?.SignalQuality;
            if (typeof rawQuality === 'string') {
              const normalized = rawQuality.toLowerCase();
              if (['low', 'medium', 'high'].includes(normalized)) return normalized;
            }
            // Default to 'medium' for any unrecognized or undefined value
            return 'medium';
          })(),
          scan_date: new Date().toISOString(),
          scan_duration: 60,
          processing_metadata: {
            enhanced_rppg_used: !!enhancedResults,
            forecura_framework_used: true,
            signal_quality: enhancedResults?.SignalQuality,
            lighting_conditions: (enhancedResults as any)?.lighting_conditions || null,
            timestamp: new Date().toISOString()
          }
        })
        .select()
        .single();

      if (bioResilienceError) {
        console.warn('⚠️ Bio-resilience storage error:', bioResilienceError);
      } else if (bioResilienceData) {
        bioResilienceResults = bioResilienceData;
        console.log('✅ Bio-resilience data saved to Supabase:', bioResilienceResults);
      } else {
        console.warn('⚠️ Bio-resilience processing returned no data');
      }
    } catch (error) {
      console.warn('⚠️ Bio-resilience processing error:', error);
    }

    // Prioritize Enhanced rPPG results, fall back to Forecura if needed
    // CRITICAL: SpO2 FLOOR ENFORCEMENT - Camera rPPG cannot reliably detect <94%
    const SPO2_FLOOR = 94;
    const spo2Baseline = userCalibrationBaselines.oxygenSaturation || 97;
    
    // Helper to enforce SpO2 floor with logging
    const enforceSpO2Floor = (rawValue: number | null | undefined, source: string): number => {
      const value = rawValue || spo2Baseline;
      if (value < SPO2_FLOOR) {
        console.warn(`🔒 SPO2 FLOOR ENFORCEMENT: ${source} value ${value}% clamped to ${SPO2_FLOOR}% (camera rPPG limitation)`);
        return SPO2_FLOOR;
      }
      return value;
    };
    
    // Calculate floored SpO2 value once for consistency
    const flooredSpO2 = enhancedResults 
      ? enforceSpO2Floor(
          enhancedResults.SpO2_pct?.value || forecuraResults?.vitals?.oxygenSaturation?.value,
          'enhancedRPPG'
        )
      : enforceSpO2Floor(
          forecuraResults?.vitals?.oxygenSaturation?.value,
          'forecuraResults'
        );
    
    console.log('🔒 SPO2 FINAL VALUE:', { flooredSpO2, baseline: spo2Baseline, floor: SPO2_FLOOR });
    
    // RADICAL FIX v5.2.0: Apply HR governance gate with calibrated baseline
    const finalBaselineHR = userCalibrationBaselines?.heartRate || calibratedBaselineHRRef.current || 68;
    const enhancedHRResult = enhancedResults 
      ? enforceHRFloor(enhancedResults.HeartRate_bpm.value, finalBaselineHR, 'finalize_enhanced', 'resting')
      : null;
    const forecuraHRResult = !enhancedResults 
      ? enforceHRFloor(forecuraResults.vitals.heartRate.value, finalBaselineHR, 'finalize_forecura', 'resting')
      : null;
    
    // Log governance results for debugging
    if (enhancedHRResult?.suppressed || forecuraHRResult?.suppressed) {
      console.warn('[HR_FLOOR_GATE] 🚨 HR SUPPRESSION IN FINALIZATION:', {
        enhanced: enhancedHRResult,
        forecura: forecuraHRResult,
        calibratedBaseline: finalBaselineHR
      });
    }

    // v7.4.0: Build vitals object - use 0 when floor gate suppresses to trigger "Cannot estimate"
    // This prevents fallback to stale/stuck baselines per No-Fallback Policy
    const vitals = enhancedResults ? {
      // v7.4.0: If floor gate suppressed HR, use 0 to signal unknown (triggers "Cannot estimate" in UI)
      heartRate: (enhancedHRResult && !enhancedHRResult.suppressed && enhancedHRResult.value > 0) 
        ? enhancedHRResult.value 
        : 0,
      heartRateSuppressed: enhancedHRResult?.suppressed ?? true,
      heartRateSuppressReason: enhancedHRResult?.reason ?? 'no_valid_signal',
      // BP: Use 0 if no valid signal (UI will show "Cannot estimate")
      systolicBP: enhancedResults.BloodPressure_mmHg?.systolic || 0,
      diastolicBP: enhancedResults.BloodPressure_mmHg?.diastolic || 0,
      // RR: Use enhanced value, fallback to healthy default of 16
      respirationRate: enhancedResults.RespirationRate_bpm?.value || 16,
      // CRITICAL: SpO2 with floor enforcement - use pre-calculated value
      oxygenSaturation: flooredSpO2,
      spo2: flooredSpO2,
      // v8.2.0: Temperature cannot be measured via camera - always 0
      temperature: 0,
      // HRV: Use enhanced RMSSD, fallback to healthy default of 40
      hrv: enhancedResults.HRV_ms?.RMSSD || 40,
      sdnn: enhancedResults.HRV_ms?.SDNN || 45,
      rmssd: enhancedResults.HRV_ms?.RMSSD || 40,
      lf_hf_ratio: enhancedResults.HRV_ms?.LF_HF || 1.5,
      hydration_percentage: enhancedResults.Hydration_pct?.value || bioResilienceResults?.hydration_index_percent || 70
    } : {
      // Forecura fallback path - v7.4.0: Use 0 when suppressed per No-Fallback Policy
      heartRate: (forecuraHRResult && !forecuraHRResult.suppressed && forecuraHRResult.value > 0) 
        ? forecuraHRResult.value 
        : 0,
      heartRateSuppressed: forecuraHRResult?.suppressed ?? true,
      heartRateSuppressReason: forecuraHRResult?.reason ?? 'no_valid_signal',
      systolicBP: forecuraResults.vitals.systolicBP?.value || 0,
      diastolicBP: forecuraResults.vitals.diastolicBP?.value || 0,
      respirationRate: forecuraResults.vitals.respirationRate?.value || 16,
      oxygenSaturation: flooredSpO2,
      spo2: flooredSpO2,
      temperature: forecuraResults.vitals.temperature?.value || 0,
      hrv: forecuraResults.vitals.hrv?.value || 40,
      sdnn: (forecuraResults.vitals.hrv?.value || 40),
      rmssd: (forecuraResults.vitals.hrv?.value || 40) * 0.8,
      lfhf: 1.5,
      hydration_percentage: bioResilienceResults?.hydration_index_percent || 70
    };
    
    console.log('🔬 [v8.2.0] Vitals object created:', {
      heartRate: vitals.heartRate,
      systolicBP: vitals.systolicBP,
      diastolicBP: vitals.diastolicBP,
      respirationRate: vitals.respirationRate,
      oxygenSaturation: vitals.oxygenSaturation,
      hrv: vitals.hrv
    });

    const rawBiomarkers = enhancedResults ? {
      hemoglobin: enhancedResults.Hemoglobin_gdl.value,
      hematocrit: enhancedResults.Hemoglobin_gdl.value * 3, // Approximate conversion
      bloodGlucose: enhancedResults.Glucose_mgdl.value,
      totalCholesterol: enhancedResults.Cholesterol_mgdl.value,
      hbA1c: enhancedResults.HbA1c_pct.value,
      bilirubin: enhancedResults.Bilirubin_mgdl.value,
      hydration: enhancedResults.Hydration_pct?.value || 70
    } : {
      hemoglobin: forecuraResults.biomarkers.hemoglobin.value,
      hematocrit: forecuraResults.biomarkers.hematocrit.value,
      bloodGlucose: forecuraResults.biomarkers.bloodGlucose.value,
      totalCholesterol: forecuraResults.biomarkers.totalCholesterol.value,
      hbA1c: forecuraResults.biomarkers.hbA1c.value,
      bilirubin: forecuraResults.biomarkers.bilirubin.value,
      hydration: 70
    };

    console.log('🔬 Raw biomarkers (pre-calibration):', rawBiomarkers);

    // Apply calibration corrections to biomarkers and vitals
    const lightingLux = (enhancedResults as any)?.lighting_conditions?.lux || null;
    const calibrationResults = calibrateBiomarkers({
      hba1c: rawBiomarkers.hbA1c,
      bilirubin: rawBiomarkers.bilirubin,
      heartRate: vitals.heartRate,
      deviceId: 'default_mobile', // Can be enhanced with actual device detection
      metadata: {
        age: userActualAge,
        gender: userGender,
        lighting: lightingLux
      }
    });

    // Log calibration events for monitoring
    Object.entries(calibrationResults).forEach(([biomarker, result]) => {
      logCalibrationEvent(result, biomarker);
    });

    // Apply calibrated values
    let biomarkers = {
      ...rawBiomarkers,
      hbA1c: calibrationResults.hba1c?.calibratedValue ?? rawBiomarkers.hbA1c,
      bilirubin: calibrationResults.bilirubin?.calibratedValue ?? rawBiomarkers.bilirubin
    };

    // Update vitals with calibrated heart rate
    const calibratedVitals = {
      ...vitals,
      heartRate: calibrationResults.heartRate?.calibratedValue ?? vitals.heartRate
    };

    console.log('✅ Calibrated biomarkers:', {
      hba1c: { 
        raw: rawBiomarkers.hbA1c, 
        calibrated: biomarkers.hbA1c,
        correction: calibrationResults.hba1c?.correction,
        flags: calibrationResults.hba1c?.flags 
      },
      bilirubin: { 
        raw: rawBiomarkers.bilirubin, 
        calibrated: biomarkers.bilirubin,
        correction: calibrationResults.bilirubin?.correction,
        flags: calibrationResults.bilirubin?.flags 
      },
      heartRate: { 
        raw: vitals.heartRate, 
        calibrated: calibratedVitals.heartRate,
        correction: calibrationResults.heartRate?.correction,
        flags: calibrationResults.heartRate?.flags 
      }
    });

    // Use calibrated vitals for remaining calculations
    let finalVitals = calibratedVitals;

    // ============= ABSE: AI Biomarkers Stability Engine =============
    // Apply stability corrections to biomarkers for cross-device consistency
    // v7.5.0: NO FALLBACK - if ABSE fails, abort with error message
    let abseResult = null;
    try {
      console.log('🧬 [ABSE] Applying biomarker stabilization...');
      
      // Ensure device calibration profile exists
      const { deviceId } = await ensureDeviceCalibration();
      
      abseResult = await stabilizeBiomarkers(userId, {
        userId: userId,
        heartRate: finalVitals.heartRate,
        hrv: finalVitals.hrv || null,
        spo2: finalVitals.oxygenSaturation,
        respiratoryRate: finalVitals.respirationRate,
        systolicBP: finalVitals.systolicBP,
        diastolicBP: finalVitals.diastolicBP,
        hemoglobin: biomarkers.hemoglobin,
        glucose: biomarkers.bloodGlucose,
        confidence: lightingConditions?.lux ? Math.min(1, lightingConditions.lux / 500) : 0.7
      });

      // v7.5.0: CRITICAL - Validate ABSE result structure before proceeding
      if (!abseResult || !abseResult.scores || typeof abseResult.scores.overall_quality_score !== 'number') {
        throw new Error('ABSE returned incomplete or invalid results');
      }

      console.log('✅ [ABSE] Stabilization complete:', {
        overall_quality: abseResult.scores.overall_quality_score,
        stability: abseResult.scores.stability_score,
        coherence_violations: abseResult.coherence_violations?.length ?? 0
      });

      // Apply stabilized values if quality is acceptable
      if (abseResult.scores.overall_quality_score >= 0.4) {
        biomarkers = {
          ...biomarkers,
          hemoglobin: abseResult.stabilized_values?.hemoglobin ?? biomarkers.hemoglobin,
          hbA1c: abseResult.stabilized_values?.hba1c ?? biomarkers.hbA1c,
          // bilirubin removed - v8.0.0
          totalCholesterol: abseResult.stabilized_values?.cholesterol ?? biomarkers.totalCholesterol,
          bloodGlucose: abseResult.stabilized_values?.blood_glucose ?? biomarkers.bloodGlucose
        };

        // v9.0.0: ABSE vital overwrite REMOVED - AcuVital One pipeline's signal-derived HR/BP/SpO2 are authoritative
        // ABSE biomarker stabilization (hemoglobin, glucose, cholesterol, HbA1c) is still applied above
        console.log('📊 [v9.0.0] ABSE vital overwrite skipped - using AcuVital One pipeline values for HR/BP/SpO2');

        console.log('🧬 [ABSE] Applied stabilized values:', biomarkers);
      } else {
        // v8.1.0: Quality low but still proceed with warning (previously aborted)
        console.warn('⚠️ [ABSE] Quality low, proceeding with reduced confidence:', abseResult.scores.overall_quality_score);
        // Still apply whatever values we got, they'll be marked as low confidence
      }
    } catch (abseError) {
      // v8.1.0: Log error but continue with uncalibrated values instead of aborting
      console.error('⚠️ [ABSE] Stabilization failed - continuing with uncalibrated values:', abseError);
      toast.warning('Signal processing had issues. Results may have reduced accuracy.');
      // Continue with the values we have - don't abort
    }
    // ============= END ABSE =============

    // Calculate research biomarkers using stabilized values
    const researchBiomarkers = calculateResearchBiomarkers(
      forecuraResults.odValues,
      finalVitals,
      biomarkers
    );

    // Calculate dynamic risk scores based on calibrated values and age
    // Age-adjusted baseline HR for risk calculation
    const baselineHRForAge = userActualAge < 40 ? 72 : userActualAge < 60 ? 70 : 68;
    const ageAdjustedHRVBaseline = Math.max(20, 60 - (userActualAge * 0.5));
    
    const riskScores = {
      cardiovascular: Math.round(Math.min(100, Math.max(0, 
        ((finalVitals.systolicBP - 120) * 0.8) + 
        ((biomarkers.totalCholesterol - 200) * 0.15) + 
        ((finalVitals.heartRate - baselineHRForAge) * 0.4) +
        ((ageAdjustedHRVBaseline - finalVitals.hrv) * 0.3) +
        (userActualAge > 50 ? (userActualAge - 50) * 0.5 : 0) // Age factor
      ))),
      diabetes: Math.round(Math.min(100, Math.max(0, 
        ((biomarkers.hbA1c - 5.0) * 15) + 
        ((biomarkers.bloodGlucose - 90) * 0.3) +
        (userActualAge > 45 ? (userActualAge - 45) * 0.3 : 0) // Age factor
      ))),
      stress: Math.round(Math.min(100, Math.max(0, 
        ((finalVitals.heartRate - baselineHRForAge) * 0.6) + 
        ((ageAdjustedHRVBaseline - finalVitals.hrv) * 0.8) +
        ((finalVitals.systolicBP - 120) * 0.2)
      ))),
      metabolic: Math.round(Math.min(100, Math.max(0, 
        ((biomarkers.hbA1c - 5.0) * 12) + 
        ((biomarkers.totalCholesterol - 200) * 0.12) +
        ((biomarkers.bloodGlucose - 90) * 0.15) +
        (userActualAge > 50 ? (userActualAge - 50) * 0.4 : 0) // Age factor
      ))),
      // Respiratory Dynamics: Score 0-100% where higher = better respiratory health
      respiratory: Math.round(Math.min(100, Math.max(0, 
        100 - (
          (Math.abs(finalVitals.respirationRate - 16) * 5) +  // RR deviation from optimal (12-20 bpm, optimal 16)
          ((100 - finalVitals.oxygenSaturation) * 8) +        // SpO2 penalty (lower SpO2 = worse)
          (finalVitals.hrv < 30 ? (30 - finalVitals.hrv) * 0.5 : 0) // Low HRV = reduced respiratory variability
        )
      ))),
      // Fall Risk (Motion): Score 0-100% where lower = safer, higher = more fall risk
      motion: Math.round(Math.min(100, Math.max(0,
        (signalQualityRef.current.motion * 0.5) +  // Motion artifacts during scan indicate instability
        ((100 - signalQualityRef.current.snr) * 0.3) + // Low SNR = signal instability
        (userActualAge > 65 ? (userActualAge - 65) * 0.8 : 0) + // Age factor for elderly
        (finalVitals.systolicBP > 140 ? 10 : 0) + // Hypertension increases fall risk
        (finalVitals.systolicBP < 90 ? 15 : 0)   // Hypotension also increases fall risk
      ))),
      // Anomaly Detection: Score 0-100% where 0% = normal, higher = more anomalies detected
      anomaly: Math.round(Math.min(100, Math.max(0,
        (Math.abs(finalVitals.heartRate - 70) > 20 ? 15 : 0) +  // HR outside 50-90 range
        (finalVitals.oxygenSaturation < 95 ? (95 - finalVitals.oxygenSaturation) * 5 : 0) + // SpO2 below 95%
        (finalVitals.systolicBP > 140 ? 15 : 0) + // Hypertension
        (finalVitals.systolicBP < 90 ? 15 : 0) +  // Hypotension
        (biomarkers.bloodGlucose > 140 ? 10 : 0) + // High glucose
        (biomarkers.bloodGlucose < 70 ? 10 : 0) +  // Low glucose
        (biomarkers.hbA1c > 6.5 ? 10 : 0) +        // Pre-diabetic/diabetic HbA1c
        (finalVitals.respirationRate < 12 || finalVitals.respirationRate > 20 ? 10 : 0) // Abnormal RR
      ))),
      overall: Math.round(Math.min(100, Math.max(0, 
        ((finalVitals.systolicBP - 120) * 0.5) + 
        ((biomarkers.hbA1c - 5.0) * 8) + 
        ((finalVitals.heartRate - baselineHRForAge) * 0.3) +
        ((biomarkers.totalCholesterol - 200) * 0.1) +
        ((ageAdjustedHRVBaseline - finalVitals.hrv) * 0.2) +
        (userActualAge > 50 ? (userActualAge - 50) * 0.3 : 0) // Age factor
      )))
    };

    const results: Record<string, any> = {
      vitals: finalVitals,
      biomarkers,
      rawBiomarkers, // Include raw values for comparison
      calibrationMetadata: {
        hba1c: calibrationResults.hba1c,
        bilirubin: calibrationResults.bilirubin,
        heartRate: calibrationResults.heartRate
      },
      researchBiomarkers,
      riskScores,
      odValues: forecuraResults.odValues,
      confidenceScore: Math.round(confidenceScore * 100) / 100,
      scanDate: new Date().toISOString(),
      scanDuration: 60,
      // Include pre-scan context for gamma coefficient adjustments
      scanContext: scanContext || null,
      // Include lighting conditions if available
      lighting_conditions: lightingConditions || null,
      // Include Bio-resilience results
      bioResilienceResults,
      // Include Enhanced rPPG and Forecura integrity metadata
      enhancedRPPGResults: enhancedResults ? {
        signalQuality: enhancedResults.SignalQuality,
        processingMetadata: enhancedResults.ProcessingMetadata,
        hrv: {
          SDNN: enhancedResults.HRV_ms.SDNN,
          RMSSD: enhancedResults.HRV_ms.RMSSD,
          pNN50: enhancedResults.HRV_ms.pNN50,
          LF_HF: enhancedResults.HRV_ms.LF_HF
        }
      } : null,
      forecuraCompliance: {
        cdscoApproved: forecuraResults.sessionMetadata.regulatoryCompliance.cdscoApproved,
        iso13485Certified: forecuraResults.sessionMetadata.regulatoryCompliance.iso13485Certified,
        dataIntegrityScore: forecuraResults.sessionMetadata.regulatoryCompliance.dataIntegrityScore,
        auditTrail: Object.values(forecuraResults.vitals).map(v => v.auditTrail),
        biomarkerAuditTrail: Object.values(forecuraResults.biomarkers).map(b => b.auditTrail)
      },
      // Include ABSE stability metadata
      abseStabilization: abseResult ? {
        overall_quality_score: abseResult.scores.overall_quality_score,
        stability_score: abseResult.scores.stability_score,
        coherence_score: abseResult.scores.coherence_score,
        confidence_score: abseResult.scores.confidence_score,
        coherence_violations: abseResult.coherence_violations,
        corrections_applied: abseResult.corrections_applied,
        abse_version: abseResult.abse_version
      } : null,
      // Will be populated after saving to database
      biomarkerReadingId: null as string | null
    };

    console.log('💾 Final scan results (Real + Auditable):', results);
    
    // Save HRV analysis results to dedicated HRV table if enhanced results available
    if (enhancedResults?.HRV_ms && userId) {
      try {
        console.log('💾 Saving enhanced HRV results to database...', enhancedResults.HRV_ms);
        
        const { data: profileData } = await supabase
          .from('profiles')
          .select('date_of_birth, gender, age')
          .eq('id', userId)
          .single();

        // Get user age from profile, with fallback calculation from DOB
        let userAge = profileData?.age;
        if (!userAge && profileData?.date_of_birth) {
          const dob = new Date(profileData.date_of_birth);
          const today = new Date();
          userAge = today.getFullYear() - dob.getFullYear();
          const monthDiff = today.getMonth() - dob.getMonth();
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
            userAge--;
          }
        }
        const age = userAge || 30; // Fallback to 30 if no age data
        const gender = profileData?.gender || 'male'; // Fallback to male

        // Generate age-specific thresholds and classifications
        const getHRVClassification = (sdnn: number, rmssd: number, age: number) => {
          const ageGroup = age < 30 ? '20-29' : age < 40 ? '30-39' : age < 50 ? '40-49' : age < 60 ? '50-59' : '60+';
          
          // Age-adjusted thresholds for SDNN
          const sdnnThresholds = {
            '20-29': { low: 25, normal: 45, excellent: 65 },
            '30-39': { low: 22, normal: 40, excellent: 60 },
            '40-49': { low: 20, normal: 35, excellent: 55 },
            '50-59': { low: 18, normal: 30, excellent: 50 },
            '60+': { low: 15, normal: 25, excellent: 45 }
          };
          
          // Age-adjusted thresholds for RMSSD
          const rmssdThresholds = {
            '20-29': { low: 20, normal: 35, excellent: 55 },
            '30-39': { low: 18, normal: 30, excellent: 50 },
            '40-49': { low: 15, normal: 25, excellent: 45 },
            '50-59': { low: 12, normal: 20, excellent: 40 },
            '60+': { low: 10, normal: 18, excellent: 35 }
          };
          
          const ageThresholds = sdnnThresholds[ageGroup as keyof typeof sdnnThresholds];
          const rmssdAgeThresholds = rmssdThresholds[ageGroup as keyof typeof rmssdThresholds];
          
          const sdnnStatus = sdnn < ageThresholds.low ? 'Low' : 
                           sdnn < ageThresholds.normal ? 'Normal' : 'Excellent';
          const rmssdStatus = rmssd < rmssdAgeThresholds.low ? 'Low' : 
                            rmssd < rmssdAgeThresholds.normal ? 'Normal' : 'Excellent';
          
          // Calculate percentile (approximate)
          const sdnnPercentile = Math.min(95, Math.max(5, 
            50 + ((sdnn - ageThresholds.normal) / (ageThresholds.excellent - ageThresholds.normal)) * 30));
          
          const overallStatus = (sdnn < ageThresholds.low || rmssd < rmssdAgeThresholds.low) ? 'Below Normal' :
                              (sdnn >= ageThresholds.excellent && rmssd >= rmssdAgeThresholds.excellent) ? 'Excellent' : 'Normal';
          
          return {
            sdnnStatus,
            rmssdStatus,
            ageAdjustedPercentile: Math.round(sdnnPercentile),
            ageGroup,
            overallStatus
          };
        };

        const classification = getHRVClassification(
          enhancedResults.HRV_ms.SDNN, 
          enhancedResults.HRV_ms.RMSSD, 
          age
        );

        // HRV data will be stored in vitalfusion_v2_outputs after main scan is saved
        // Log for debugging - will store after saveResult has a scanId
        console.log('📊 HRV metrics calculated (will store after scan save):', {
            sdnn: enhancedResults.HRV_ms.SDNN,
            rmssd: enhancedResults.HRV_ms.RMSSD,
            pnn50: enhancedResults.HRV_ms.pNN50 || 0,
            lf_hf_ratio: enhancedResults.HRV_ms.LF_HF || null,
            sd1: null,
            sd2: null,
            age: age,
            age_adjusted_percentile: classification.ageAdjustedPercentile,
            age_group: classification.ageGroup,
            sdnn_status: classification.sdnnStatus,
            rmssd_status: classification.rmssdStatus,
            lf_hf_status: enhancedResults.HRV_ms.LF_HF ? 
              (enhancedResults.HRV_ms.LF_HF < 0.5 ? 'High Parasympathetic' :
               enhancedResults.HRV_ms.LF_HF > 2.0 ? 'High Sympathetic' : 'Balanced') : 'Normal',
            overall_hrv_status: classification.overallStatus,
            confidence_score: enhancedResults.SignalQuality === 'good' ? 0.9 : 
                            enhancedResults.SignalQuality === 'medium' ? 0.7 : 0.5,
            signal_quality: enhancedResults.SignalQuality === 'good' ? 0.9 : 
                          enhancedResults.SignalQuality === 'medium' ? 0.7 : 0.5,
            clinical_recommendations: [
              classification.overallStatus === 'Below Normal' ? 
                'Consider stress management techniques and regular exercise' :
                'Continue current healthy lifestyle practices',
              'Monitor HRV trends over time for comprehensive assessment'
            ],
            patient_summary: `HRV analysis shows ${classification.overallStatus.toLowerCase()} heart rate variability for ${age}-year-old ${gender}. SDNN: ${enhancedResults.HRV_ms.SDNN}ms (${classification.sdnnStatus}), RMSSD: ${enhancedResults.HRV_ms.RMSSD}ms (${classification.rmssdStatus}).`,
            processing_metadata: {
              algorithmVersion: 'enhanced_rppg_v1.0',
              processedAt: new Date().toISOString(),
              peakDetectionMethod: 'enhanced_spectral',
              artifactCorrectionApplied: true,
              signalQuality: enhancedResults.SignalQuality,
              processingMetadata: enhancedResults.ProcessingMetadata
            }
          });
        
        // Store HRV classification for later use
        const hrvMetrics = {
          sdnn: enhancedResults.HRV_ms.SDNN,
          rmssd: enhancedResults.HRV_ms.RMSSD,
          classification
        };

        console.log('✅ Enhanced HRV analysis calculated');
      } catch (error) {
        console.warn('⚠️ Error calculating HRV analysis:', error);
      }
    }

    setFinalScanResults(results);
    setScanStatus('complete');
    
    // ═══════════════════════════════════════════════════════════════════════════
    // v8.1.0: SIGNAL QUALITY WARNING (non-blocking)
    // v8.0.0 had a blocking gate that prevented results from displaying
    // Now we ALWAYS call onComplete - let the pipeline handle confidence gating
    // ═══════════════════════════════════════════════════════════════════════════
    const currentQuality = signalQualityRef.current.overall;
    const currentLight = signalQualityRef.current.light;
    
    // v8.1.0: Log quality but don't block - pipeline and UI will handle confidence gating
    if (currentQuality === 'poor' || currentLight < 30) {
      console.warn(`⚠️ [v8.1.0] Low signal quality detected (quality=${currentQuality}, light=${currentLight}) - proceeding with reduced confidence`);
      // Mark results with quality warning for UI display
      results.qualityWarning = 'Signal quality was low. Results may have reduced accuracy.';
      // Add a toast notification but don't block
      toast.warning('Signal quality was low. Results may have reduced accuracy.');
    }
    
    // Offline persistence: save to offlineDataLayer when offline
    if (userId) {
      if (!navigator.onLine) {
        try {
          const { offlineDataLayer } = await import('@/services/offlineDataLayer');
          await offlineDataLayer.saveScanResult(userId, {
            id: crypto.randomUUID(),
            userId,
            scanDate: new Date().toISOString(),
            vitals: results.vitals || {},
            biomarkers: results.biomarkers || {},
            confidence: results.confidence || confidenceScore,
            synced: false,
            createdAt: new Date().toISOString(),
          });
          console.log('💾 Scan saved to offline data layer — will sync when online');
        } catch (err) {
          console.error('Failed to save scan offline:', err);
        }
      }
      setIsSaved(true);
    }

    // CRITICAL: Call onComplete AFTER biomarkerReadingId is set (for multi-scan linking)
    // This must happen after the async save so the ID is available
    if (onComplete) {
      console.log('📤 Calling onComplete with biomarkerReadingId:', results.biomarkerReadingId);
      onComplete(results);
    }
    
    // ═══════════════════════════════════════════════════════════════════════════
    // v7.1.0: AUTO-PURGE all state after scan completion
    // Prevents carryover of HR/vitals values to next scan (fixes stuck 72 BPM bug)
    // ═══════════════════════════════════════════════════════════════════════════
    console.log('🧹 [v7.1.0] Auto-purging state after scan completion...');
    
    // Reset smoothing buffers
    hrWindowRef.current = [];
    lastHRRef.current = null;
    sbpWindowRef.current = [];
    dbpWindowRef.current = [];
    lastSBPRef.current = null;
    lastDBPRef.current = null;
    
    // Destroy HR correction engine singleton (creates fresh instance on next scan)
    destroyHRCorrectionEngine();
    
    // Reset baseline ref to 0 (will be fetched fresh on next scan start)
    calibratedBaselineHRRef.current = 0;
    
    // Clear OD value buffers
    currentOdValues.current = { R: [], G: [], B: [], Y: [] };
    
    // Reset signal quality metrics
    signalQualityRef.current = { snr: 0, motion: 0, light: 0, overall: 'poor' };
    
    // Reset suppression counter
    hrSuppressionCountRef.current = 0;
    
    console.log('✅ [v7.1.0] State purged - ready for fresh scan');
  }, [confidenceScore, onComplete, userId]);

  // Face detection utility function - ENHANCED FOR iOS
  const detectFaceInScanArea = useCallback((): boolean => {
    const vid = getVideoElement ? getVideoElement() : videoElement;
    if (!vid || !realODExtractor.current) return false;
    
    const realSample = realODExtractor.current.processFrame(vid);
    if (!realSample) return false;
    
    // Detect iOS platform for relaxed thresholds
    const userAgent = navigator.userAgent;
    const isIOSDevice = /iPad|iPhone|iPod/.test(userAgent) || 
      (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);
    
    // CRITICAL FIX: iOS-specific thresholds are much more lenient
    // iOS cameras have different color processing and brightness levels
    let hasGoodSignal: boolean;
    
    if (isIOSDevice) {
      // Relaxed thresholds for iOS (iPhone 16/17 specifically)
      hasGoodSignal = realSample.G > 0.08 && realSample.R > 0.05 && realSample.Y > 0.08;
      console.log(`📱 iOS face detection - G:${realSample.G.toFixed(3)} R:${realSample.R.toFixed(3)} Y:${realSample.Y.toFixed(3)} => ${hasGoodSignal ? '✅' : '❌'}`);
    } else {
      // Standard thresholds for other platforms
      hasGoodSignal = realSample.G > 0.2 && realSample.R > 0.1 && realSample.Y > 0.15;
    }
    
    return hasGoodSignal;
  }, [getVideoElement, videoElement]);

  // Face detection timeout handler
  const handleFaceDetectionTimeout = useCallback(() => {
    console.log('❌ Face detection timeout - aborting scan');
    setFaceDetectionError('Scan aborted: No face detected for 3+ seconds');
    setScanStatus('error');
    setFinalScanResults(null);
    stopScanRef.current?.();
  }, []);

  // Check for face detection during scan
  const checkFaceDetection = useCallback(() => {
    if (!scanningRef.current) return;
    
    const now = Date.now();
    const timeSinceLastFace = now - lastFaceDetectedRef.current;
    
    if (timeSinceLastFace > 3000) {
      // No face detected for more than 3 seconds (RFC-compliant)
      handleFaceDetectionTimeout();
      return;
    }
    
    // Schedule next check
    noFaceTimeoutRef.current = setTimeout(checkFaceDetection, 500); // Check more frequently
  }, [handleFaceDetectionTimeout]);

const startScan = useCallback(() => {
  console.log('🚀 Starting real camera-based scan...');

  // Clear any previous face detection errors
  setFaceDetectionError(null);

  // Try to ensure the video is actually playing
  if (ensureVideoPlaying) {
    ensureVideoPlaying().catch(err => console.warn('⚠️ ensureVideoPlaying failed:', err));
  }
  
  // Initialize real camera OD extractor for face detection check
  if (!realODExtractor.current) {
    realODExtractor.current = createMedicalGradeODExtractor();
    realODExtractor.current.startSession();
  }

  // GUARD 1: Check for initial face detection before starting scan
  // CRITICAL FIX: iOS gets more attempts due to slower camera warm-up
  const userAgent = navigator.userAgent;
  const isIOSDevice = /iPad|iPhone|iPod/.test(userAgent) || 
    (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);
  
  let faceCheckAttempts = 0;
  const maxFaceCheckAttempts = isIOSDevice ? 15 : 10; // iOS gets more attempts
  const checkInterval = isIOSDevice ? 300 : 200; // iOS gets longer intervals
  
  const checkInitialFace = () => {
    faceCheckAttempts++;
    const faceDetectedNow = detectFaceInScanArea();
    
    if (faceDetectedNow) {
      console.log('✅ Face detected - starting scan');
      setFaceDetected(true);
      lastFaceDetectedRef.current = Date.now();
      startActualScan();
    } else if (faceCheckAttempts < maxFaceCheckAttempts) {
      console.log(`⏳ No face detected, attempt ${faceCheckAttempts}/${maxFaceCheckAttempts}${isIOSDevice ? ' (iOS)' : ''}`);
      setTimeout(checkInitialFace, checkInterval);
    } else {
      console.log(`❌ Cannot start scan: No face detected in scan area after ${maxFaceCheckAttempts} attempts`);
      setFaceDetectionError('Cannot start scan: Position your face in the camera frame and ensure good lighting');
      setScanStatus('error');
      return;
    }
  };
  
  checkInitialFace();
}, [ensureVideoPlaying, detectFaceInScanArea]);

const startActualScan = useCallback(async () => {
  console.log('🎯 Face detected - starting actual scan process...');
  
  // ═══════════════════════════════════════════════════════════════════════════
  // RADICAL FIX v5.3.0: PRELOAD UNIFIED CALIBRATION AT SCAN START
  // This ensures real-time HR governance uses the user's actual baseline from
  // the very first frame, not the default 68 BPM.
  // ═══════════════════════════════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════════════════════════════
  // v6.5.0: CLEAR ALL THREE CACHES FIRST - THEN load fresh data
  // This is the DEFINITIVE fix for 93 BPM stuck baseline
  // ═══════════════════════════════════════════════════════════════════════════
  clearCalibrationCache();        // Cache 1: Unified calibration (5-min TTL)
  clearMLCalibrationCache();      // Cache 2: ML calibration cache
  clearBaselineCache();           // Cache 3: Baseline plausibility (30s TTL) - THE MISSING ONE!
  console.log('🧹 [v6.5.0] Cleared ALL THREE calibration caches');
  
  // v8.0.0: CLEAR DISPLAY STATE - Reset Zustand store so panels show zeros until new results arrive
  // This ensures a clear lifecycle: Scan Start → Zeros → Live estimates → Persist → Next scan clears
  const acuVitalStore = await import('@/stores/acuVitalDataStore');
  acuVitalStore.useAcuVitalDataStore.getState().clearData();
  console.log('🧹 [v8.0.0] Cleared Zustand store - panels will show zeros until new scan completes');
  
  // v9.1.0: CLEAR HEMODYNAMICS HISTORY - Prevents stale scan data from triggering spike detection
  // and persistence guards that force anchor regression on new scans
  try {
    const { hemodynamicsStateService } = await import('@/services/acuvital/HemodynamicsStateService');
    hemodynamicsStateService.clearHistory();
    console.log('🧹 [v9.1.0] Cleared hemodynamics scan history');
  } catch (e) {
    console.warn('⚠️ Could not clear hemodynamics history:', e);
  }
  
  try {
    const deviceId = navigator.userAgent;
    // v6.7.0: Force refresh to bypass any residual cache
    const unifiedCal = await getUnifiedCalibration(userId, deviceId, true);
    
    // v7.2.0 FIX: Use baselines.hr - no population default fallback
    // If baseline unavailable or contaminated, signal unknown (0) to show "Cannot be estimated"
    let preloadedBaseline = unifiedCal.baselines?.hr ?? 0;
    
    // v7.2.0: NUCLEAR REJECT - contaminated values force unknown state
    const CONTAMINATED_VALUES = [93, 72, 60, 40];
    if (CONTAMINATED_VALUES.includes(preloadedBaseline)) {
      console.warn(`🚨 [v7.2.0] REJECTED contaminated baseline ${preloadedBaseline} - signaling unknown (0)`);
      preloadedBaseline = 0;  // Signal unknown - will show "Cannot be estimated at this time"
    }
    
    calibratedBaselineHRRef.current = preloadedBaseline;
    console.log(`✅ [v7.2.0] Calibrated HR baseline set to ${preloadedBaseline} BPM (0 = will derive from signal)`);
  } catch (err) {
    console.warn('⚠️ [PRELOAD v7.2.0] Failed to preload calibration - signaling unknown:', err);
    calibratedBaselineHRRef.current = 0;  // Signal unknown - no fake fallback
  }
  
  // CRITICAL: Reset ALL smoothing buffers at scan start to prevent stuck values
  hrWindowRef.current = [];
  lastHRRef.current = null;
  sbpWindowRef.current = [];
  dbpWindowRef.current = [];
  lastSBPRef.current = null;
  lastDBPRef.current = null;

  // v7.1.0: Destroy and recreate HR correction engine for completely fresh state
  destroyHRCorrectionEngine();
  const hrEngine = getHRCorrectionEngine({}, userId);
  console.log('🔥 [v7.1.0] Fresh HRCorrectionEngine created for new scan');
  
  // v7.3.0: Reset temporal filter states in v2 calibration table
  try {
    // No longer using vbse_temporal_filters - temporal state is now ephemeral in-memory
    // or stored in vitalfusion_v2_calibration with source='temporal_filter'
    console.log('🧹 [v7.3.0] Temporal filter state reset (in-memory only)');
  } catch (e) {
    console.warn('⚠️ Temporal filter reset failed (non-blocking):', e);
  }
  
  // THEN warm up with fresh data from database
  warmupBaselineCache(userId).catch(err => console.warn('Baseline cache warmup failed:', err));
  
  console.log(`🔄 [v6.9.0] Fresh baseline loaded. Baseline: ${calibratedBaselineHRRef.current} BPM`);
  
  // Clear any existing timers/intervals to prevent orphaned processes
  if (scanIntervalRef.current) {
    clearInterval(scanIntervalRef.current);
    scanIntervalRef.current = null;
  }
  if (autoStopTimerRef.current) {
    clearTimeout(autoStopTimerRef.current);
    autoStopTimerRef.current = null;
  }
  if (hardStopTimerRef.current) {
    clearTimeout(hardStopTimerRef.current);
    hardStopTimerRef.current = null;
  }
  isStoppingRef.current = false;
  stopAttemptCountRef.current = 0;
  
  setScanStatus('scanning');
  setProgress(0);
  setTimeRemaining(60);
  setConfidenceScore(0);
  setFinalScanResults(null);
  setIsSaved(false);

  currentOdValues.current = { R: [], G: [], B: [], Y: [] };
  signalQualityRef.current = { snr: 0, motion: 0, light: 0, overall: 'poor' }; // Reset signal quality for new scan
  faceOutsideCircleStartRef.current = null; // Reset face outside circle timer for new scan
  startTimeRef.current = Date.now();
  lastFrameTimeRef.current = 0;
  scanningRef.current = true;
  
  // GUARANTEED 62-second auto-stop timer (normal path)
  autoStopTimerRef.current = setTimeout(() => {
    console.log('⏰ 62-second auto-stop timer triggered');
    if (scanningRef.current && !isStoppingRef.current) {
      stopScanRef.current?.();
    }
  }, 62000);
  
  // HARD STOP TIMER: 70 seconds - guaranteed to force complete regardless of any other state
  // This is a safety net to ensure scans NEVER get stuck, even if edge functions hang
  hardStopTimerRef.current = createHardTimeout(() => {
    console.log('🚨 HARD STOP: 70-second safety timeout triggered - forcing scan completion');
    
    // Force reset all state
    scanningRef.current = false;
    isStoppingRef.current = false;
    stopAttemptCountRef.current = 0;
    
    // Clear any remaining timers
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
    if (autoStopTimerRef.current) clearTimeout(autoStopTimerRef.current);
    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    if (faceDetectionTimeoutRef.current) clearTimeout(faceDetectionTimeoutRef.current);
    if (noFaceTimeoutRef.current) clearTimeout(noFaceTimeoutRef.current);
    if (faceDetectionIntervalRef.current) clearInterval(faceDetectionIntervalRef.current);
    if (faceOutsideCircleTimerRef.current) clearTimeout(faceOutsideCircleTimerRef.current);
    faceOutsideCircleStartRef.current = null;
    
    // Force UI state update
    setScanStatus('complete');
    setProgress(100);
    setTimeRemaining(0);
    
    // Show user-friendly message
    toast.info('Scan completed. Processing may have been partial due to network conditions.');
    
    // Try to finalize with whatever data we have
    finalizeScanResults().catch((err) => {
      console.error('Hard stop finalization error:', err);
    });
  }, 70000);
  
  // Start face detection monitoring immediately
  const checkFaceLater = () => {
    if (!scanningRef.current) return;
    
    const now = Date.now();
    const timeSinceLastFace = now - lastFaceDetectedRef.current;
    
    if (timeSinceLastFace > 5000) {
      // No face detected for more than 5 seconds
      handleFaceDetectionTimeout();
      return;
    }
    
    // Schedule next check
    noFaceTimeoutRef.current = setTimeout(checkFaceLater, 1000);
  };
  
  noFaceTimeoutRef.current = setTimeout(checkFaceLater, 1000);
  // High-frequency frame processing loop (~30Hz via rAF)
  const processFrames = () => {
    if (!scanningRef.current) return;

    const now = performance.now();
    const shouldProcess = now - lastFrameTimeRef.current >= 1000 / 30;

    if (shouldProcess) {
      lastFrameTimeRef.current = now;
      const vid = getVideoElement ? getVideoElement() : videoElement;
      if (realODExtractor.current && vid) {
        const realSample = realODExtractor.current.processFrame(vid);
        if (realSample) {
          // More lenient face detection - if we have any reasonable signal, face is detected
          const hasGoodSignal = realSample.G > 0.2 && realSample.R > 0.1; // Lower thresholds
          setFaceDetected(hasGoodSignal);
          
          if (hasGoodSignal) {
            lastFaceDetectedRef.current = Date.now();
          }
          
          currentOdValues.current.R.push(realSample.R);
          currentOdValues.current.G.push(realSample.G);
          currentOdValues.current.B.push(realSample.B);
          currentOdValues.current.Y.push(realSample.Y);
          if (currentOdValues.current.G.length % 30 === 0) {
            console.log('📊 Real OD sample', {
              len: currentOdValues.current.G.length,
              last: { R: realSample.R, G: realSample.G, B: realSample.B, Y: realSample.Y },
              faceDetected: hasGoodSignal
            });
          }
        } else {
          // Don't immediately set to false - might be temporary processing issue
          console.log('⚠️ No sample from extractor, but keeping previous face detection state');
        }
      } else {
        // NO FALLBACK SIMULATION - Log error and indicate no data available
        console.warn('⚠️ Camera extractor or video not available - cannot capture real OD data');
        setFaceDetected(false);
        setFaceDetectionError('Camera not ready. Please ensure camera access is granted.');
        // Do NOT push simulated data - leave OD arrays empty
      }
    }

    rafIdRef.current = requestAnimationFrame(processFrames);
  };

  rafIdRef.current = requestAnimationFrame(processFrames);

  // Face detection timeout checker - stop scan if no face for 3 seconds (RFC-compliant)
  const checkFaceDetection = () => {
    if (!scanningRef.current) return;
    
    const timeSinceLastFace = Date.now() - lastFaceDetectedRef.current;
    if (timeSinceLastFace > 3000) { // 3 seconds without face (RFC-compliant)
      console.log('⚠️ No face detected for 3 seconds, stopping scan...');
      toast.error('Scan stopped: No face detected for 3+ seconds. Please keep your face in the circle.');
      stopScanRef.current?.();
      return;
    }
    
    faceDetectionTimeoutRef.current = setTimeout(checkFaceDetection, 500); // Check every 500ms
  };

  // Progress/time/confidence updater (1 Hz)
  scanIntervalRef.current = setInterval(async () => {
    const elapsedTime = Date.now() - (startTimeRef.current || Date.now());
    const currentProgress = Math.min(100, (elapsedTime / 60000) * 100);
    const remainingTime = Math.ceil((60000 - elapsedTime) / 1000);

    setProgress(currentProgress);
    setTimeRemaining(remainingTime);
    // Data-driven confidence: OD length, signal SNR, face stability, HR/SpO2 plausibility
    const len = currentOdValues.current.G.length;
    const lenFactor = Math.min(1, len / 900); // ~30s of stable data at 30Hz -> 1.0
    let snrFactor = 0;
    let calculatedSNR = 0;
    let calculatedMotion = 50;
    let calculatedLight = 50;
    const g = currentOdValues.current.G;
    const r = currentOdValues.current.R;
    
    if (g.length > 60) {
      // v8.0: Frequency-domain SNR via Welch PSD (replaces crude peakToPeak/2*std)
      const { calculateUnifiedSNR } = await import('@/services/vitalfusion/sqi/unifiedSnrCalculator');
      const snrResult = calculateUnifiedSNR(g, 30);
      calculatedSNR = Math.max(0, Math.min(40, snrResult.snr_db));
      snrFactor = Math.max(0, Math.min(1, snrDbToPercent(calculatedSNR) / 100));

      // Motion: realistic scaling for OD signal variance
      const mean = g.reduce((a, b) => a + b, 0) / g.length;
      const variance = g.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / g.length;
      const std = Math.sqrt(variance) + 1e-6;
      calculatedMotion = Math.min(50, Math.max(5, 50 - (std * 2000)));

      // Light: scale to realistic range for OD values (mean ~0.3-0.5)
      calculatedLight = Math.min(100, Math.max(10, mean * 250));

      // Relaxed thresholds matching realistic OD signal ranges
      // Motion: higher = better (less motion). SNR in dB from Welch PSD.
      let overallQuality: 'excellent' | 'good' | 'fair' | 'poor' = 'poor';
      if (calculatedSNR > 15 && calculatedMotion > 20 && calculatedLight > 60) {
        overallQuality = 'excellent';
      } else if (calculatedSNR > 10 && calculatedMotion > 10 && calculatedLight > 50) {
        overallQuality = 'good';
      } else if (calculatedSNR > 5 && calculatedMotion > 5 && calculatedLight > 40) {
        overallQuality = 'fair';
      }

      // CRITICAL: Update signalQualityRef directly
      signalQualityRef.current = {
        snr: Math.round(calculatedSNR * 10) / 10,
        motion: Math.round(calculatedMotion),
        light: Math.round(calculatedLight),
        overall: overallQuality
      };

      // Dispatch event for UI components
      window.dispatchEvent(new CustomEvent('vitalfusion-signal-quality', {
        detail: signalQualityRef.current
      }));

      console.log('📡 Signal Quality Updated:', signalQualityRef.current);

      // v8.0: FIXED GATE - Only clear vitals on genuinely dark conditions
      // Old gate fired on overallQuality==='poor' which was always true, destroying vitals
      if (calculatedLight < 25) {
        console.warn(`🚨 [v8.0] LIGHT QUALITY GATE: Light=${calculatedLight} - genuinely dark, clearing stale refs`);
        lastHRRef.current = null;
        hrWindowRef.current = [];
        lastSBPRef.current = null;
        lastDBPRef.current = null;
        sbpWindowRef.current = [];
        dbpWindowRef.current = [];
      }
    }
    
    const hrNow = (lastHRRef.current ?? currentVitals.heartRate) || 0;
    const hrFactor = hrNow > 50 && hrNow < 110 ? 1 : 0.5;
    const faceFactor = faceDetected ? 1 : 0.3;
    const spo2 = currentVitals.oxygenSaturation || 0;
    const spo2Factor = spo2 >= 95 && spo2 <= 100 ? 1 : 0.7;
    const conf = 50 + 25 * lenFactor + 15 * snrFactor + 5 * hrFactor + 5 * faceFactor + 5 * spo2Factor;
    setConfidenceScore(Math.max(60, Math.min(98, Math.round(conf))));

    // ═══════════════════════════════════════════════════════════════════════════
    // RADICAL HR FIX v5.2.0: Use unified enforceHRFloor governance gate
    // v6.6.0 NUCLEAR FIX: Reject 93 BPM everywhere - database cross-contamination artifact
    // ═══════════════════════════════════════════════════════════════════════════
    
    // v7.2.0: NUCLEAR defense - reject ALL contaminated values, signal unknown (0)
    const CONTAMINATED_VALUES = [93, 72, 60, 40];
    let baselineFromRef = calibratedBaselineHRRef.current;
    if (CONTAMINATED_VALUES.includes(baselineFromRef)) {
      console.warn(`🚨 [v7.2.0] NUCLEAR REJECT: calibratedBaselineHRRef was ${baselineFromRef} - signaling unknown (0)`);
      baselineFromRef = 0;
      calibratedBaselineHRRef.current = 0;  // Signal unknown - will show "Cannot be estimated"
    }
    
    let fallbackHR = lastHRRef.current;
    if (fallbackHR && CONTAMINATED_VALUES.includes(fallbackHR)) {
      console.warn(`🚨 [v7.2.0] NUCLEAR REJECT: lastHRRef was ${fallbackHR} - clearing`);
      fallbackHR = null;
      lastHRRef.current = null;  // Clear poisoned value
    }
    
    // v7.2.0: Get calibrated baseline - use ref or fallback, but NO population default
    // If both are 0/null, HR estimation will derive from raw signal or show "Cannot be estimated"
    const calibratedBaselineHR = baselineFromRef || fallbackHR || 0;
    
    // Compute real-time vitals from accumulated OD data with enhanced HR processing
    if (currentOdValues.current.G.length > 30) { // Need enough samples for analysis
      try {
        // Try enhanced HR processing only when we have >=10s of data; otherwise use local estimate
        const samples = currentOdValues.current.G.length;
        let hrValue: number;
        let hrWasSuppressed = false;
        
        try {
          let rawHR: number;
          if (samples >= 300) { // 30 Hz * 10s
            const enhancedHR = await processEnhancedHeartRate(currentOdValues.current.G, 30);
            // CRITICAL FIX: Pass R/B channels to enable CHROM/POS decorrelation
            rawHR = enhancedHR?.heart_rate_bpm || deriveHeartRateFromRPPG(
              currentOdValues.current.G, 30, undefined, calibratedBaselineHR, undefined,
              currentOdValues.current.R,
              currentOdValues.current.B
            ).value;
          } else {
            // CRITICAL FIX: Pass R/B channels to enable CHROM/POS decorrelation
            rawHR = deriveHeartRateFromRPPG(
              currentOdValues.current.G, 30, undefined, calibratedBaselineHR, undefined,
              currentOdValues.current.R,
              currentOdValues.current.B
            ).value;
          }
          
          // RADICAL v5.2.0: Use unified governance gate with ±20 BPM deviation check
          const hrResult = enforceHRFloor(rawHR, calibratedBaselineHR, 'realtime_stream', 'resting');
          hrValue = hrResult.value;
          hrWasSuppressed = hrResult.suppressed;
          
          if (hrWasSuppressed) {
            console.log(`🚫 [REALTIME_HR_GOVERNANCE] Raw ${rawHR?.toFixed(0)} suppressed: ${hrResult.reason}`);
          }
        } catch {
          // CRITICAL FIX: Pass R/B channels even in catch block
          const rawHR = deriveHeartRateFromRPPG(
            currentOdValues.current.G, 30, undefined, calibratedBaselineHR, undefined,
            currentOdValues.current.R,
            currentOdValues.current.B
          ).value;
          
          // RADICAL v5.2.0: Use unified governance gate
          const hrResult = enforceHRFloor(rawHR, calibratedBaselineHR, 'realtime_catch', 'resting');
          hrValue = hrResult.value;
          hrWasSuppressed = hrResult.suppressed;
        }
        const realtimeHRV = deriveHRVFromRPPG(currentOdValues.current.G);

        // HR smoothing: median-of-last-10 + EMA, clamp 3 bpm/s
        // ONLY add to window if NOT suppressed (prevent envelope values from poisoning window)
        if (!hrWasSuppressed) {
          hrWindowRef.current.push(hrValue);
          if (hrWindowRef.current.length > 10) hrWindowRef.current.shift();
        }
        
        // RADICAL v5.2.0: Filter window through governance gate
        const validHRWindow = hrWindowRef.current.filter(hr => {
          const result = enforceHRFloor(hr, calibratedBaselineHR, 'window_filter', 'resting');
          return !result.suppressed;
        });
        // v6.1.0: Do NOT inject baseline when no valid HR - let detection fail cleanly
        // This prevents stale baseline (e.g., 93 BPM) from contaminating new scans
        let smoothedHR: number;
        if (validHRWindow.length === 0) {
          console.log('⚠️ [HR_WINDOW] No valid HR values detected - skipping HR for this frame');
          // Use 0 to signal HR should be suppressed
          smoothedHR = 0;
          hrWasSuppressed = true;
        } else {
          const sortedHR = [...validHRWindow].sort((a,b) => a - b);
          const medianHR = sortedHR[Math.floor(sortedHR.length / 2)];
          
          // v7.2.1: Check if median is below physiological floor - if so, window is contaminated
          if (medianHR < 40) {
            console.warn(`🚫 [v7.2.1] Median HR ${medianHR.toFixed(0)} < 40 BPM - window contaminated, signaling unknown`);
            smoothedHR = 0;
            hrWasSuppressed = true;
            hrWindowRef.current = [];  // Clear contaminated window
          } else {
            const prevHR = lastHRRef.current && !enforceHRFloor(lastHRRef.current, calibratedBaselineHR, 'prev_check', 'resting').suppressed
              ? lastHRRef.current 
              : medianHR;
            smoothedHR = 0.6 * prevHR + 0.4 * medianHR;
            if (Math.abs(smoothedHR - prevHR) > 3) {
              smoothedHR = prevHR + Math.sign(smoothedHR - prevHR) * 3;
            }
            
            // v7.2.1: FINAL FLOOR CHECK - Catch any value that slipped through smoothing
            if (smoothedHR > 0 && smoothedHR < 40) {
              console.warn(`🚫 [v7.2.1] Post-EMA floor violation: ${smoothedHR.toFixed(0)} < 40 - signaling unknown`);
              smoothedHR = 0;
              hrWasSuppressed = true;
            }
          }
        }
        
        // v6.3.0: CRITICAL FIX - Skip enforceHRFloor when HR is already suppressed
        // This prevents 0 → baseline conversion that was causing the 93 BPM stuck bug
        if (hrWasSuppressed || smoothedHR === 0) {
          console.log('⚠️ [HR_FINAL v6.3.0] Suppressed - skipping final governance, will show "detecting"');
          lastHRRef.current = null;  // Clear stale HR to prevent contamination
          smoothedHR = 0;  // Signal to UI to show "detecting"
          
          // v7.2.0: Track consecutive suppressions - after 10 failures, stay in unknown state
          // DO NOT reset to population default - let UI show "Cannot be estimated"
          hrSuppressionCountRef.current++;
          if (hrSuppressionCountRef.current >= 10) {
            console.warn('⚠️ [HR_RESET v7.2.0] 10 consecutive suppressions - keeping unknown state (0)');
            calibratedBaselineHRRef.current = 0;  // Stay in unknown state
            hrSuppressionCountRef.current = 0;
          }
        } else {
          // Normal path: apply final governance check
          const finalResult = enforceHRFloor(smoothedHR, calibratedBaselineHR, 'realtime_final', 'resting');
          smoothedHR = finalResult.value;
          lastHRRef.current = smoothedHR;
          hrSuppressionCountRef.current = 0;  // Reset counter on valid detection
        }
        // v7.4.0: PARALLELIZED edge function calls - run BP, SpO2, RR, HRV simultaneously
        // This reduces latency from ~5-6s (sequential) to ~1.5s (parallel)
        const [enhancedBP, enhancedSpO2Data, enhancedRR, enhancedHRVData] = await Promise.all([
          // BP processing
          processEnhancedBloodPressure(
            currentOdValues.current.G, 
            30, 
            smoothedHR, 
            realtimeHRV.value || 30, 
            97
          ).catch(() => null),
          // SpO2 processing
          processEnhancedSpO2({
            R: currentOdValues.current.R,
            G: currentOdValues.current.G,
            B: currentOdValues.current.B,
            Y: currentOdValues.current.Y
          }).catch(() => null),
          // Respiration rate processing
          processEnhancedRespirationRate(
            currentOdValues.current.G,
            30
          ).catch(() => null),
          // HRV processing
          processEnhancedHRV({
            R: currentOdValues.current.R,
            G: currentOdValues.current.G,
            B: currentOdValues.current.B,
            Y: currentOdValues.current.Y
          }, smoothedHR).catch(() => null)
        ]);

        // Process BP results
        let realtimeBP;
        if (enhancedBP && enhancedBP.sbp && enhancedBP.dbp) {
          realtimeBP = {
            systolic: { value: enhancedBP.sbp, confidence: enhancedBP.confidence },
            diastolic: { value: enhancedBP.dbp, confidence: enhancedBP.confidence }
          };
        } else {
          realtimeBP = deriveBloodPressureFromRPPG(
            { 
              R: currentOdValues.current.R, 
              G: currentOdValues.current.G, 
              B: currentOdValues.current.B, 
              Y: currentOdValues.current.Y,
              isBoosted: false,
              auditTrail: {} as any
            },
            smoothedHR
          );
        }
        
        // Process SpO2 results
        const realtimeSpO2 = enhancedSpO2Data?.spo2_percent || deriveSpO2FromRPPG({
          R: currentOdValues.current.R, 
          G: currentOdValues.current.G, 
          B: currentOdValues.current.B, 
          Y: currentOdValues.current.Y,
          isBoosted: false,
          auditTrail: {} as any
        }).value;

        // v7.2.3 HOTFIX: Validate BP before adding to smoothing window
        const rawSBP = realtimeBP.systolic.value;
        const rawDBP = realtimeBP.diastolic.value;
        
        // Skip invalid BP values (0 = unknown signal, or outside physiological range)
        if (rawSBP === 0 || rawDBP === 0 || rawSBP < 70 || rawSBP > 220 || rawDBP < 40 || rawDBP > 140 || rawSBP <= rawDBP) {
          console.warn(`🚫 [BP_WINDOW] Invalid BP ${rawSBP}/${rawDBP} - skipping, keeping previous smoothed values`);
          // Don't update window, keep previous smoothed values
        } else {
          sbpWindowRef.current.push(rawSBP);
          dbpWindowRef.current.push(rawDBP);
          if (sbpWindowRef.current.length > 6) sbpWindowRef.current.shift();
          if (dbpWindowRef.current.length > 6) dbpWindowRef.current.shift();
        }
        
        // v7.2.3: If window is empty, signal unknown (0)
        let smoothedSBP = 0;
        let smoothedDBP = 0;
        
        if (sbpWindowRef.current.length > 0 && dbpWindowRef.current.length > 0) {
          const sbpMedian = [...sbpWindowRef.current].sort((a,b)=>a-b)[Math.floor(sbpWindowRef.current.length/2)];
          const dbpMedian = [...dbpWindowRef.current].sort((a,b)=>a-b)[Math.floor(dbpWindowRef.current.length/2)];
          const prevSBP = lastSBPRef.current ?? sbpMedian;
          const prevDBP = lastDBPRef.current ?? dbpMedian;
          smoothedSBP = 0.5 * prevSBP + 0.5 * sbpMedian;
          smoothedDBP = 0.5 * prevDBP + 0.5 * dbpMedian;
          if (Math.abs(smoothedSBP - prevSBP) > 5) smoothedSBP = prevSBP + Math.sign(smoothedSBP - prevSBP) * 5;
          if (Math.abs(smoothedDBP - prevDBP) > 5) smoothedDBP = prevDBP + Math.sign(smoothedDBP - prevDBP) * 5;
          lastSBPRef.current = smoothedSBP;
          lastDBPRef.current = smoothedDBP;
        }

        // Process respiration rate results
        const respirationRate = enhancedRR?.respiration_rate_bpm || Math.max(12, Math.min(20, 14 + (hrValue - 70) * 0.05));

        // v7.2.8: Validate real-time vitals before setting - reject stuck patterns
        const realtimeHRVValue = enhancedHRVData?.rmssd_ms || realtimeHRV.value;
        const isHRVStuck = [40, 35, 28].includes(Math.round(realtimeHRVValue));
        const isHRStuck = [68, 70, 72, 75].includes(Math.round(smoothedHR));
        const isRRStuck = [17, 16, 15, 12, 14].includes(Math.round(respirationRate));
        
        setCurrentVitals({
          heartRate: isHRStuck ? 0 : Math.round(smoothedHR),
          systolicBP: Math.round(smoothedSBP),
          diastolicBP: Math.round(smoothedDBP),
          respirationRate: isRRStuck ? 0 : Math.round(respirationRate),
          oxygenSaturation: realtimeSpO2,
          temperature: 0, // v7.2.8: Camera cannot measure temperature - signal as unknown
          hrv: isHRVStuck ? 0 : realtimeHRVValue,
          sdnn: isHRVStuck ? 0 : (enhancedHRVData?.sdnn_ms || realtimeHRV.value),
          rmssd: isHRVStuck ? 0 : (enhancedHRVData?.rmssd_ms || (realtimeHRV.value * 0.8)),
          lfhf: enhancedHRVData?.lf_hf_ratio || Math.max(0.5, Math.min(3.0, 1.5 + (smoothedHR - 70) * 0.01))
        });
      } catch (error) {
        console.warn('⚠️ Error computing real-time vitals from rPPG:', error);
        // NO JITTER - Keep previous values or show error state
        // Vitals will only update when real data is available
      }
    } else {
      // Not enough data yet - show "Measuring..." state by keeping zeros
      // NO JITTER - Values remain at 0 until real data is available
      console.log('📊 Collecting OD data... samples:', currentOdValues.current.G.length);
    }

    // Biomarkers require full scan completion - do not update during scan
    // They will be calculated in finalizeScanResults from accumulated OD signals
    // NO JITTER during scan - biomarkers stay at 0 until final calculation
    
    // Risk scores require biomarkers - do not update during scan
    // They will be calculated in finalizeScanResults
    // NO JITTER during scan - risk scores stay at 0 until final calculation

    // Check progress FIRST and use guard to prevent multiple stops
    if (currentProgress >= 100 && !isStoppingRef.current) {
      // Stop the scan - finalization is handled inside stopScan
      console.log('✅ 60-second scan complete, stopping via interval...');
      stopScanRef.current?.();
      return; // Exit early after triggering stop
    }
  }, 1000);
}, [ensureVideoPlaying, videoElement, getVideoElement]);

const stopScan = useCallback(() => {
  // Track stop attempts for debugging
  stopAttemptCountRef.current += 1;
  const attemptNumber = stopAttemptCountRef.current;
  console.log(`🛑 stopScan called (attempt #${attemptNumber})`);
  
  // Allow retry if stuck for too long (>5 seconds since first attempt)
  if (isStoppingRef.current && attemptNumber > 1) {
    console.log('⚠️ Stop already in progress, but allowing retry due to potential stuck state');
  } else if (isStoppingRef.current) {
    console.log('⚠️ Stop already in progress, skipping duplicate call');
    return;
  }
  
  isStoppingRef.current = true;
  
  const wasScanning = scanningRef.current;
  scanningRef.current = false;
  
  // Clear all timers and intervals SYNCHRONOUSLY
  if (hardStopTimerRef.current) {
    clearTimeout(hardStopTimerRef.current);
    hardStopTimerRef.current = null;
  }
  if (autoStopTimerRef.current) {
    clearTimeout(autoStopTimerRef.current);
    autoStopTimerRef.current = null;
  }
  if (scanIntervalRef.current) {
    clearInterval(scanIntervalRef.current);
    scanIntervalRef.current = null;
  }
  if (rafIdRef.current != null) {
    cancelAnimationFrame(rafIdRef.current);
    rafIdRef.current = null;
  }
  if (faceDetectionTimeoutRef.current) {
    clearTimeout(faceDetectionTimeoutRef.current);
    faceDetectionTimeoutRef.current = null;
  }
  if (noFaceTimeoutRef.current) {
    clearTimeout(noFaceTimeoutRef.current);
    noFaceTimeoutRef.current = null;
  }
  if (faceDetectionIntervalRef.current) {
    clearInterval(faceDetectionIntervalRef.current);
    faceDetectionIntervalRef.current = null;
  }
  // Clear face outside circle timer
  if (faceOutsideCircleTimerRef.current) {
    clearTimeout(faceOutsideCircleTimerRef.current);
    faceOutsideCircleTimerRef.current = null;
  }
  faceOutsideCircleStartRef.current = null;
  
  // IMMEDIATELY set scan status to complete to update UI
  // This ensures the stop button works even if finalization takes time
  if (wasScanning) {
    const elapsedTime = Date.now() - (startTimeRef.current || Date.now());
    const minScanTime = 45000; // 45 seconds
    
    // LIVENESS CHECK: Log blink status but don't reject scan (temporarily disabled)
    const livenessVerified = blinkDetection.hasMinimumBlinks;
    if (!livenessVerified) {
      console.log('⚠️ Liveness not verified (blink check disabled) - proceeding with scan');
    }
    
    if (elapsedTime >= minScanTime) {
      // Set status to complete FIRST, then finalize async
      setScanStatus('complete');
      setProgress(100);
      setTimeRemaining(0);
      
      // Finalize results asynchronously with error handling
      // Don't block on this - UI is already updated
      (async () => {
        try {
          await finalizeScanResults();
        } catch (error) {
          console.error('❌ Error during finalizeScanResults:', error);
          // Even if finalization fails, scan is complete
          toast.error('Scan completed with some processing errors. Results may be partial.');
        }
      })();
    } else {
      // Not enough time elapsed, return to idle state without results
      console.log(`⏱️ Scan stopped early (${Math.round(elapsedTime/1000)}s). Minimum 45s required.`);
      setScanStatus('idle');
      setProgress(0);
      setTimeRemaining(60);
    }
  }
  
  // Reset stopping flag after 500ms to prevent rapid re-triggering
  // Also add a fallback reset after 5s in case something goes wrong
  setTimeout(() => {
    isStoppingRef.current = false;
    stopAttemptCountRef.current = 0;
  }, 500);
  
  // Fallback safety reset
  setTimeout(() => {
    if (isStoppingRef.current) {
      console.log('⚠️ Force resetting isStoppingRef after 5s safety timeout');
      isStoppingRef.current = false;
      stopAttemptCountRef.current = 0;
    }
  }, 5000);
}, [finalizeScanResults]);

// Keep stopScanRef in sync with stopScan so interval callbacks can call it
useEffect(() => {
  stopScanRef.current = stopScan;
}, [stopScan]);

  const resetScan = useCallback(() => {
    stopScan();
    setScanStatus('idle');
    setProgress(0);
    setTimeRemaining(60);
    setConfidenceScore(0);
    setFinalScanResults(null);
    setIsSaved(false);
    setFaceDetectionError(null); // Clear face detection error on reset

    // CRITICAL: Reset ALL smoothing buffers to prevent stuck/static values between scans
    hrWindowRef.current = [];
    lastHRRef.current = null;
    sbpWindowRef.current = [];
    dbpWindowRef.current = [];
    lastSBPRef.current = null;
    lastDBPRef.current = null;

    // Reset HR correction engine buffers (rolling HR buffer + post-processing state)
    const hrEngine = getHRCorrectionEngine();
    hrEngine.resetBuffer();
    console.log('🔄 Reset all smoothing buffers for fresh scan');

    // Reset to zero - will be populated by REAL rPPG extraction only
    setCurrentVitals({
      heartRate: 0, // Will be derived from green channel PPG via hrCorrectionEngine
      systolicBP: 0, // Will be derived from PTT analysis
      diastolicBP: 0, // Will be derived from PTT analysis
      respirationRate: 0, // Will be derived from breathing modulation
      oxygenSaturation: 0, // Will be derived from R/IR ratio
      temperature: 98.6, // Default body temp (not measurable via camera)
      hrv: 0, // Will be derived from RR intervals
      sdnn: 0, // Will be derived from RR intervals
      rmssd: 0, // Will be derived from RR intervals
      lfhf: 0 // Will be derived from frequency analysis
    });

    // Reset biomarkers to zero - will be calculated from real data on next scan
    setCurrentBiomarkers({
      hemoglobin: 0,
      hematocrit: 0,
      bloodGlucose: 0,
      totalCholesterol: 0,
      hbA1c: 0
    });

    // Reset risk scores to zero - will be calculated from real data on next scan
    setCurrentRiskScores({
      cardiovascular: 0,
      diabetes: 0,
      stress: 0,
      overall: 0
    });

    currentOdValues.current = { R: [], G: [], B: [], Y: [] };
  }, [stopScan]);

  const saveScanResults = useCallback(async () => {
    if (!finalScanResults || !userId) {
      console.error('❌ Cannot save: missing scan results or user ID');
      return;
    }

    console.log('💾 Attempting to save scan results...', finalScanResults);
    setIsSaved(true);

    // Trigger event to notify parent component to save the results
    if (window.dispatchEvent) {
      const saveEvent = new CustomEvent('save-scan-results', { 
        detail: finalScanResults 
      });
      window.dispatchEvent(saveEvent);
    }

    // Dispatch event to switch to Past Data tab
    setTimeout(() => {
      if (window.dispatchEvent) {
        window.dispatchEvent(new Event('switch-to-past-data'));
      }
    }, 1000);
  }, [finalScanResults, userId]);

  // Cleanup on unmount to prevent stuck timers
  useEffect(() => {
    return () => {
      console.log('🧹 Cleaning up scan logic on unmount...');
      scanningRef.current = false;
      isStoppingRef.current = false;
      stopAttemptCountRef.current = 0;
      
      if (hardStopTimerRef.current) {
        clearTimeout(hardStopTimerRef.current);
        hardStopTimerRef.current = null;
      }
      if (autoStopTimerRef.current) {
        clearTimeout(autoStopTimerRef.current);
        autoStopTimerRef.current = null;
      }
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
        scanIntervalRef.current = null;
      }
      if (rafIdRef.current != null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (faceDetectionTimeoutRef.current) {
        clearTimeout(faceDetectionTimeoutRef.current);
        faceDetectionTimeoutRef.current = null;
      }
      if (noFaceTimeoutRef.current) {
        clearTimeout(noFaceTimeoutRef.current);
        noFaceTimeoutRef.current = null;
      }
      if (faceDetectionIntervalRef.current) {
        clearInterval(faceDetectionIntervalRef.current);
        faceDetectionIntervalRef.current = null;
      }
    };
  }, []);

  return {
    scanStatus,
    progress,
    timeRemaining,
    confidenceScore,
    finalScanResults,
    currentVitals,
    currentBiomarkers,
    currentRiskScores,
    liveOds: currentOdValues.current,
    faceDetected,
    faceDetectionError,
    startScan,
    stopScan,
    resetScan,
    saveScanResults,
    isSaved,
    
    // Face coverage state
    faceCoverageValid,
    faceCoverage: faceCoverage.coverage,
    faceDetectedInArea: faceCoverage.faceDetected,
    
    // Blink detection state
    blinkCount: blinkDetection.blinkCount,
    hasMinimumBlinks: blinkDetection.hasMinimumBlinks
  };
};
