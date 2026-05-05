/**
 * Forecura ZROAP™ - Main Anthropometry Hook
 * Orchestrates pose detection, feature extraction, and inference
 * Supports flexible visibility modes (full body, upper body, seated, partial)
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { useStreamPersistentCamera } from '@/hooks/useStreamPersistentCamera';
import { 
  detectPoseKeypoints, 
  validatePoseQuality,
  extractAnthropometricFeatures,
  predictBodyMeasurements,
  detectVisibilityMode,
  estimateHeightFromUpperBody,
  estimateWeightFromUpperBody
} from '@/services/anthropometry';
import { VisibilityResult } from '@/services/anthropometry/visibilityDetection';
import { PrivacyManager } from '@/services/anthropometry/privacyManager';
import { AnthropometryResult, ProcessingMetrics } from '@/types/anthropometry';

export const useAnthropometry = () => {
  const camera = useStreamPersistentCamera();
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<AnthropometryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [visibilityResult, setVisibilityResult] = useState<VisibilityResult | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  
  const privacyManager = useRef(new PrivacyManager());
  const processingCanvas = useRef<HTMLCanvasElement | null>(null);
  const visibilityCheckInterval = useRef<NodeJS.Timeout | null>(null);
  
  /**
   * Initialize processing canvas (hidden, in-memory only)
   */
  const initializeCanvas = useCallback(() => {
    if (!processingCanvas.current) {
      const canvas = document.createElement('canvas');
      canvas.style.display = 'none';
      processingCanvas.current = canvas;
    }
    return processingCanvas.current;
  }, []);

  /**
   * Check visibility in real-time for positioning guide
   */
  const checkVisibility = useCallback(() => {
    if (!camera.videoRef.current || !camera.isActive) return;
    
    const canvas = initializeCanvas();
    const keypoints = detectPoseKeypoints(camera.videoRef.current, canvas);
    
    if (keypoints) {
      const visibility = detectVisibilityMode(keypoints);
      setVisibilityResult(visibility);
    }
  }, [camera.videoRef, camera.isActive, initializeCanvas]);

  // Real-time visibility detection
  useEffect(() => {
    if (camera.isActive && !isProcessing) {
      visibilityCheckInterval.current = setInterval(checkVisibility, 500);
    }
    
    return () => {
      if (visibilityCheckInterval.current) {
        clearInterval(visibilityCheckInterval.current);
      }
    };
  }, [camera.isActive, isProcessing, checkVisibility]);
  
  /**
   * Process single frame for anthropometry with visibility mode support
   */
  const processFrame = useCallback(async () => {
    if (!camera.videoRef.current || !camera.isActive) return null;
    
    const startTime = performance.now();
    const canvas = initializeCanvas();
    
    try {
      // STEP 1: Capture frame (ephemeral)
      privacyManager.current.recordFrameCapture();
      const poseStart = performance.now();
      
      // STEP 2: Detect pose keypoints
      const keypoints = detectPoseKeypoints(camera.videoRef.current, canvas);
      const poseTime = performance.now() - poseStart;
      
      if (!keypoints) {
        throw new Error('Failed to detect pose keypoints');
      }
      
      // STEP 3: Detect visibility mode
      const visibility = detectVisibilityMode(keypoints);
      
      // STEP 4: Validate pose quality (mode-aware)
      const validation = validatePoseQuality(keypoints, visibility.mode);
      if (!validation.isValid) {
        throw new Error(`Poor pose quality: ${validation.issues.join(', ')}`);
      }
      
      // Collect warnings
      if (validation.warnings.length > 0) {
        setWarnings(validation.warnings);
      }
      
      // STEP 5: Extract features
      const features = extractAnthropometricFeatures(
        keypoints,
        camera.videoRef.current.videoWidth,
        camera.videoRef.current.videoHeight
      );
      
      // STEP 6: Predict measurements based on visibility mode
      const inferenceStart = performance.now();
      let measurements;
      
      if (visibility.mode === 'full_body') {
        measurements = predictBodyMeasurements(features);
      } else if (visibility.mode === 'upper_body') {
        // Use upper body estimation
        const heightEstimate = estimateHeightFromUpperBody(keypoints);
        const weightEstimate = estimateWeightFromUpperBody(features, heightEstimate.estimated_height_cm);
        
        measurements = {
          height_cm: heightEstimate.estimated_height_cm,
          weight_kg: weightEstimate.estimated_weight_kg,
          body_type_vector: [0.33, 0.34, 0.33] as [number, number, number],
          confidence_score: heightEstimate.confidence * visibility.accuracyMultiplier,
          estimation_method: heightEstimate.estimation_method,
          height_uncertainty_cm: heightEstimate.height_uncertainty_cm,
          weight_uncertainty_kg: weightEstimate.weight_uncertainty_kg
        };
      } else {
        throw new Error('Insufficient visibility for measurement');
      }
      
      const inferenceTime = performance.now() - inferenceStart;
      
      // STEP 7: Clear canvas immediately
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      privacyManager.current.verifyFrameDeletion();
      
      const totalTime = performance.now() - startTime;
      
      // Record metrics
      const metrics: ProcessingMetrics = {
        frame_processing_time_ms: totalTime - poseTime - inferenceTime,
        pose_detection_time_ms: poseTime,
        inference_time_ms: inferenceTime,
        total_time_ms: totalTime,
        frames_analyzed: 1,
        memory_cleared: true
      };
      
      privacyManager.current.recordMetrics(metrics);
      
      return {
        measurements,
        confidence: validation.confidence * measurements.confidence_score * visibility.accuracyMultiplier,
        visibilityMode: visibility.mode
      };
    } catch (err: any) {
      console.error('Frame processing error:', err);
      
      // Ensure canvas is cleared even on error
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      
      return null;
    }
  }, [camera.videoRef, camera.isActive, initializeCanvas]);
  
  /**
   * Run anthropometry measurement sequence
   * Analyzes multiple frames for better accuracy
   */
  const runMeasurement = useCallback(async () => {
    if (!camera.isActive) {
      setError('Camera not active');
      return;
    }
    
    setIsProcessing(true);
    setError(null);
    setProgress(0);
    
    const measurements: any[] = [];
    const framesToAnalyze = 10;
    
    try {
      for (let i = 0; i < framesToAnalyze; i++) {
        const result = await processFrame();
        
        if (result) {
          measurements.push(result);
        }
        
        setProgress(((i + 1) / framesToAnalyze) * 100);
        
        // Wait 200ms between frames
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      if (measurements.length === 0) {
        throw new Error('Failed to capture valid measurements');
      }
      
      // Average measurements for better accuracy
      const avgHeight = measurements.reduce((sum, m) => sum + m.measurements.height_cm, 0) / measurements.length;
      const avgWeight = measurements.reduce((sum, m) => sum + m.measurements.weight_kg, 0) / measurements.length;
      const avgConfidence = measurements.reduce((sum, m) => sum + m.confidence, 0) / measurements.length;
      
      const avgBodyType = measurements[0].measurements.body_type_vector;
      
      const finalResult: AnthropometryResult = {
        session_id: privacyManager.current.getSessionId(),
        height_cm: Math.round(avgHeight * 10) / 10,
        weight_kg: Math.round(avgWeight * 10) / 10,
        bmi: Math.round((avgWeight / Math.pow(avgHeight / 100, 2)) * 10) / 10,
        body_type_vector: avgBodyType,
        confidence_score: Math.round(avgConfidence * 100) / 100,
        source: 'Optical Anthropometry v1.0 (local inference)',
        timestamp: new Date().toISOString(),
        validation_status: avgConfidence > 0.8 ? 'valid' : avgConfidence > 0.6 ? 'low_confidence' : 'retry_needed'
      };
      
      setResult(finalResult);
      console.log('Privacy compliance:', privacyManager.current.generateComplianceReport());
      
    } catch (err: any) {
      setError(err.message || 'Measurement failed');
    } finally {
      setIsProcessing(false);
      setProgress(100);
    }
  }, [camera.isActive, processFrame]);
  
  /**
   * Reset measurement
   */
  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setProgress(0);
    privacyManager.current.clearSession();
  }, []);
  
  return {
    ...camera,
    isProcessing,
    result,
    error,
    progress,
    visibilityResult,
    warnings,
    runMeasurement,
    reset
  };
};
