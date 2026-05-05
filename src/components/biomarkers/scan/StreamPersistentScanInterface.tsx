import React, { useEffect, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useStablePersistentCamera } from '@/hooks/useStablePersistentCamera';
import { useEnhancedScanInterface } from '@/hooks/useEnhancedScanInterface';
import { useBiomarkerReadings } from '@/hooks/biomarkers/useBiomarkerReadings';
import { useLuxMonitor } from '@/hooks/biomarkers/useLuxMonitor';
import { useLightingQualityMonitor } from '@/hooks/biomarkers/useLightingQualityMonitor';
import { useCircadianOptional } from '@/contexts/CircadianRhythmContext';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { supabase } from '@/integrations/supabase/client';
import { PersistentVideoBackground } from './PersistentVideoBackground';
import { ScanIdle } from './ScanIdle';
import { ScanInProgress } from './ScanInProgress';
import { ScanResults } from './ScanResults';
import { BlinkDetectionMessage } from './BlinkDetectionMessage';
import { useAcuVitalPipeline } from '@/hooks/acuvital/useAcuVitalPipeline';
import { ACUVITAL_EVENTS, type PipelineStageProgress } from '@/services/acuvital/rppgPipeline';
import confetti from 'canvas-confetti';
import { Progress } from '@/components/ui/progress';
import type { ScanMethodMode } from './ScanModeSelector';

interface StreamPersistentScanInterfaceProps {
  userId?: string;
  onScanComplete?: (results: any) => void;
  onODSignalsUpdate?: (signals: { R: number[]; G: number[]; B: number[]; Y: number[] }) => void;
  onVideoRefUpdate?: (ref: React.RefObject<HTMLVideoElement>) => void;
  onSaveToParticipant?: (biomarkerReadingId: string, metadata: {
    signal_quality_score?: number;
    lighting_score?: number;
    motion_stability_score?: number;
    device_id?: string;
  }) => Promise<void>;
  loggedInUserId?: string; // The actual logged-in user performing the scan
  hideCalibration?: boolean; // Hide calibration info in multi-scan context
  isAcuVitalOne?: boolean; // Use AcuVital One pipeline
}

export const StreamPersistentScanInterface: React.FC<StreamPersistentScanInterfaceProps> = ({ 
  userId, 
  onScanComplete,
  onODSignalsUpdate,
  onVideoRefUpdate,
  onSaveToParticipant,
  loggedInUserId,
  hideCalibration = false,
  isAcuVitalOne = false
}) => {
  // Scan mode state (face or finger)
  const [scanMode, setScanMode] = useState<ScanMethodMode>('face');
  
  // Initialize camera with scan mode support
  const camera = useStablePersistentCamera(scanMode);
  const isMobile = useIsMobile();
  
  // Use loggedInUserId if provided (multi-scan mode), otherwise use userId
  const actualUserId = loggedInUserId || userId;
  const { addReading } = useBiomarkerReadings(actualUserId);
  const circadian = useCircadianOptional();
  const { toast } = useToast();
  const [hasSaved, setHasSaved] = React.useState(false);
  const [scanIsActive, setScanIsActive] = React.useState(false);
  const [isProcessingCircadian, setIsProcessingCircadian] = React.useState(false);
  
  // AcuVital pipeline progress state
  const [acuVitalProgress, setAcuVitalProgress] = useState<PipelineStageProgress | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const lastCelebratedScanIdRef = useRef<string | null>(null);

  // Handle scan mode changes - switch camera
  const handleScanModeChange = async (newMode: ScanMethodMode) => {
    if (newMode !== scanMode) {
      setScanMode(newMode);
      await camera.switchToScanMode(newMode);
    }
  };

  // LUX monitoring for lighting quality assessment - active during scanning
  const { luxQuality, isMonitoring, measureCurrentLux } = useLuxMonitor({
    videoRef: camera.videoRef,
    canvasRef: camera.canvasRef,
    isActive: scanIsActive,
    updateInterval: 2000
  });

  // Lighting quality monitoring for intelligent scan duration
  const lightingMonitor = useLightingQualityMonitor({
    videoElement: camera.videoRef.current,
    canvasElement: camera.canvasRef.current,
    isScanning: scanIsActive,
    biomarkerMode: true, // AI Biomarkers mode requires minimum 45s
    onDurationChange: (newDuration) => {
      console.log('📊 Adaptive scan duration updated:', newDuration);
    },
    onQualityChange: (quality) => {
      console.log('💡 Lighting quality update:', quality.class, 'SNR:', quality.snr);
    }
  });

  // AcuVital-specific pipeline (RFC-001 compliant)
  const acuVitalPipeline = useAcuVitalPipeline({
    userId,
    fitzpatrickType: 'III', // TODO: Get from user profile
    onProgress: (progress) => {
      setAcuVitalProgress(progress);
      // Dispatch pipeline progress event for external listeners
      window.dispatchEvent(new CustomEvent(ACUVITAL_EVENTS.PIPELINE_PROGRESS, {
        detail: progress
      }));
    },
    onComplete: (output) => {
      console.log('✅ AcuVital Pipeline completed:', output.pipelineVersion);
      setAcuVitalProgress(null);
      
      // Trigger sparkle confetti celebration
      triggerConfetti();
      
      // Dispatch AcuVital-specific completion event (namespaced per RFC-001)
      window.dispatchEvent(new CustomEvent(ACUVITAL_EVENTS.SCAN_COMPLETE, {
        detail: output
      }));
    },
    onError: (error) => {
      console.error('❌ AcuVital Pipeline failed:', error);
      setAcuVitalProgress(null);
    }
  });
  
  // Sparkle confetti celebration function
  const triggerConfetti = () => {
    setShowConfetti(true);
    const duration = 2500;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };
    
    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        clearInterval(interval);
        setShowConfetti(false);
        return;
      }
      
      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: 0.2 + Math.random() * 0.1, y: Math.random() * 0.4 }, colors: ['#002244', '#c5a572', '#4a90d9', '#22c55e'] });
      confetti({ ...defaults, particleCount, origin: { x: 0.7 + Math.random() * 0.1, y: Math.random() * 0.4 }, colors: ['#002244', '#c5a572', '#4a90d9', '#22c55e'] });
    }, 250);
  };
  
  // Track scan start time for duration calculation
  const scanStartTimeRef = useRef<number>(0);

  const scan = useEnhancedScanInterface({
    userId, 
    isAcuVitalOne,
    onScanComplete: async (results) => {
      console.log('🎯 Enhanced scan completed with rPPG pipeline integration');
      
      // ══════════════════════════════════════════════════════════════════════════════
      // ACUVITAL ONE ROUTING - RFC-001 COMPLIANT
      // If isAcuVitalOne, route to dedicated AcuVital pipeline (NOT VitalFusion)
      // ══════════════════════════════════════════════════════════════════════════════
      // HOT FIX: Accept OD from either odSignals or odValues for payload resilience
      const odPayload = results.odSignals || results.odValues;
      if (isAcuVitalOne && odPayload) {
        console.log('🔀 Routing to AcuVital One dedicated pipeline (RFC-001)');
        
        const scanDuration = Math.round((Date.now() - scanStartTimeRef.current) / 1000);
        
        // Execute the proprietary AcuVital pipeline with selected scan mode
        const pipelineOutput = await acuVitalPipeline.executePipeline(
          odPayload,
          scanDuration || 60,
          scanMode
        );
        
        // For AcuVital Multi-Scan, trigger onSaveToParticipant with the acuvital_scans.id
        if (pipelineOutput && onSaveToParticipant) {
          const acuvitalScanId = (pipelineOutput as any).storedScanId;
          if (acuvitalScanId) {
            console.log('📝 Saving AcuVital scan to participant:', acuvitalScanId);
            await onSaveToParticipant(acuvitalScanId, {
              signal_quality_score: pipelineOutput.sqiResult?.score || 0.85,
              lighting_score: 0.85,
              motion_stability_score: pipelineOutput.sqiResult?.components?.roiStability || 0.85,
              device_id: 'web-app'
            });
          }
        }
        
        // NCE Feature Extraction — extract face/eye from OD signals (privacy-safe)
        try {
          const { extractNCEFaceInput, extractNCEEyeInput } = await import('@/services/nce/nceScanBridge');
          const faceConf = results.faceConfidence ?? 0.7;
          const faceInput = extractNCEFaceInput(odPayload, faceConf);
          const eyeInput = extractNCEEyeInput(odPayload, faceConf);
          
          // Attach NCE features to the latest scan in the store
          const { useAcuVitalDataStore } = await import('@/stores/acuVitalDataStore');
          const store = useAcuVitalDataStore.getState();
          if (store.latestScan) {
            store.setLatestScan({
              ...store.latestScan,
              nceFeatures: { faceInput, eyeInput },
            });
          }
          
          // Dispatch event for downstream NCE consumers
          window.dispatchEvent(new CustomEvent('nce-features-ready', {
            detail: { faceInput, eyeInput, timestamp: Date.now() }
          }));
          console.log('🧠 NCE features extracted from SpectraSense OD signals');
        } catch (nceErr) {
          console.warn('⚠️ NCE feature extraction skipped:', nceErr);
        }
        
        // AcuVital uses namespaced events (acuvital:v1:*)
        if (onScanComplete) onScanComplete({ ...results, storedScanId: (pipelineOutput as any)?.storedScanId });
        return; // Early return - AcuVital pipeline complete
      }
      
      // ══════════════════════════════════════════════════════════════════════════════
      // LEGACY PIPELINE (non-AcuVital scans)
      // ══════════════════════════════════════════════════════════════════════════════
      window.dispatchEvent(new CustomEvent('legacy-pipeline-started', {
        detail: { timestamp: Date.now(), stage: 'post-processing' }
      }));
      
      // Capture final LUX measurement before completing
      const finalLux = luxQuality;
      if (finalLux) {
        console.log('💡 Final LUX conditions:', finalLux);
        // Add lighting conditions to results
        results.lighting_conditions = {
          lux: finalLux.lux,
          quality: finalLux.quality,
          signal_quality: finalLux.signalQuality,
          recommendation: finalLux.recommendation
        };
      }
      
      // Dispatch node progress events for pipeline visualization
      const pipelineNodes = ['Signal Extraction', 'HR Estimation', 'Quality Check', 'Biomarker Calc', 'Risk Assessment'];
      pipelineNodes.forEach((nodeName, idx) => {
        window.dispatchEvent(new CustomEvent('legacy-node-processed', {
          detail: { node: idx + 1, total: pipelineNodes.length, name: nodeName }
        }));
      });
      
      // Bio-resilience data is now automatically calculated and stored during scan processing
      // No additional edge function calls needed - everything is handled in Supabase
      console.log('🔬 Enhanced scan completed with rPPG pipeline integration');
      if (results.enhancedRPPG) {
        console.log('🔬 Enhanced rPPG Results:', results.enhancedRPPG);
      }
      if (results.bioResilienceResults) {
        console.log('✅ Bio-resilience data already stored to Supabase during scan processing');
      }
      
      // Dispatch pipeline complete event
      window.dispatchEvent(new CustomEvent('legacy-pipeline-complete', {
        detail: { timestamp: Date.now(), success: true }
      }));
      
      // Call the optional parent callback
      if (onScanComplete) onScanComplete(results);

      // Dispatch unified scan completion event for downstream processors (circadian, HRV, etc.)
      window.dispatchEvent(new CustomEvent('scan-complete', {
        detail: {
          scanResults: results,
          userId,
          timestamp: new Date().toISOString()
        }
      }));
    },
    ensureVideoPlaying: camera.ensureVideoConnection,
    videoElement: camera.videoRef.current || undefined,
    getVideoElement: () => camera.videoRef.current || undefined,
    lightingConditions: luxQuality ? {
      lux: luxQuality.lux,
      quality: luxQuality.quality,
      signal_quality: luxQuality.signalQuality,
      recommendation: luxQuality.recommendation
    } : undefined
  });
  
  // Track scan start for duration calculation
  useEffect(() => {
    if (scan.scanStatus === 'scanning') {
      scanStartTimeRef.current = Date.now();
    }
  }, [scan.scanStatus]);

  // Forward videoRef to parent if requested (non-intrusive)
  useEffect(() => {
    if (onVideoRefUpdate) {
      onVideoRefUpdate(camera.videoRef);
    }
  }, [onVideoRefUpdate, camera.videoRef]);

  // Periodically forward live OD signals while scanning (read-only)
  useEffect(() => {
    if (!onODSignalsUpdate) return;
    let timer: number | null = null;
    const tick = () => {
      if (scan.scanStatus === 'scanning') {
        onODSignalsUpdate({
          R: [...(scan.liveOds.R || [])],
          G: [...(scan.liveOds.G || [])],
          B: [...(scan.liveOds.B || [])],
          Y: [...(scan.liveOds.Y || [])]
        });
      }
      timer = window.setTimeout(tick, 500);
    };
    timer = window.setTimeout(tick, 500);
    return () => { if (timer) window.clearTimeout(timer); };
  }, [onODSignalsUpdate, scan.scanStatus]);


  const handleStartScan = () => {
    console.log('🚀 Starting scan with persistent video...');
    
    // Enable scan protection to prevent camera interruption
    camera.enableScanProtection();
    
    // Activate LUX monitoring
    setScanIsActive(true);
    
    // Take initial LUX measurement
    measureCurrentLux().then((lux) => {
      if (lux) {
        console.log('💡 Initial LUX measurement:', lux);
      }
    });
    
    // Ensure video connection before starting
    camera.ensureVideoConnection().then(() => {
      scan.startScan();
    }).catch((error) => {
      console.error('❌ Failed to ensure video connection before scan:', error);
      // Start scan anyway - the protection will prevent stream interruption
      scan.startScan();
    });
  };

  const handleStopScan = () => {
    console.log('🛑 Stopping scan and removing camera protection...');
    scan.stopScan();
    
    // Deactivate LUX monitoring
    setScanIsActive(false);
    
    // Disable scan protection after stopping
    setTimeout(() => {
      camera.disableScanProtection();
    }, 1000);
  };

  const handleResetScan = () => {
    console.log('🔄 Resetting scan and removing camera protection...');
    scan.resetScan();
    
    // Reset confetti ref so next scan completion triggers it again
    lastCelebratedScanIdRef.current = null;
    
    // Deactivate LUX monitoring
    setScanIsActive(false);
    
    // Disable scan protection after reset
    setTimeout(() => {
      camera.disableScanProtection();
    }, 1000);
  };

  // Updated reference ranges with correct thresholds
  const referenceRanges = {
    heartRate: { min: 60, max: 100, unit: 'bpm' },
    bloodPressure: { 
      systolic: { min: 90, max: 120, unit: 'mmHg' },
      diastolic: { min: 60, max: 80, unit: 'mmHg' }
    },
    respirationRate: { min: 12, max: 20, unit: 'breaths/min' },
    spO2: { min: 94, max: 100, unit: '%' },
    temperature: { min: 97.0, max: 99.0, unit: '°F' },
    hrv: { min: 20, max: 50, unit: 'ms' },
    hemoglobin: { min: 12.0, max: 17.5, unit: 'g/dL' },
    hematocrit: { min: 36, max: 50, unit: '%' },
    bloodGlucose: { min: 70, max: 100, unit: 'mg/dL' },
    hbA1c: { min: 4.0, max: 5.7, unit: '%' },
    totalCholesterol: { min: 125, max: 200, unit: 'mg/dL' },
    bilirubin: { min: 0.3, max: 1.0, unit: 'mg/dL' }
  };

  const getBiomarkerInterpretation = (name: string, value: number): string => {
    const range = referenceRanges[name as keyof typeof referenceRanges];
    if (!range) return 'Normal';
    
    if ('min' in range && 'max' in range) {
      if (value < range.min) return 'Low';
      if (value > range.max) return 'High';
      return 'Normal';
    }
    
    return 'Normal';
  };

  const countAbnormalValues = (): number => {
    if (!scan.finalScanResults) return 0;
    
    let abnormalCount = 0;
    const vitals = scan.finalScanResults.vitals || {};
    const biomarkers = scan.finalScanResults.biomarkers || {};
    
    Object.keys(vitals).forEach(key => {
      if (getBiomarkerInterpretation(key, vitals[key]) !== 'Normal') {
        abnormalCount++;
      }
    });
    
    Object.keys(biomarkers).forEach(key => {
      if (getBiomarkerInterpretation(key, biomarkers[key]) !== 'Normal') {
        abnormalCount++;
      }
    });
    
    return abnormalCount;
  };

  const historicalReadings: any[] = [];

  const handleExportPDF = () => {
    console.log('Exporting PDF...');
  };

  const handleShareByEmail = () => {
    console.log('Sharing by email...');
  };

  const handleShareByWhatsApp = () => {
    console.log('Sharing by WhatsApp...');
  };

  // Render scan results state
  if (scan.scanStatus === 'complete' && scan.finalScanResults) {
    const handleSaveClick = async () => {
      if (!hasSaved && actualUserId && scan.finalScanResults) {
        const success = await addReading(scan.finalScanResults);
        if (success) {
          setHasSaved(true);
          
          // If this is a participant scan (onSaveToParticipant provided), also save to participant_scans
          if (onSaveToParticipant) {
            // Get the biomarker reading ID from the saved reading
            const { data: savedReading } = await supabase
              .from('ai_biomarker_readings')
              .select('id')
              .eq('user_id', actualUserId)
              .order('created_at', { ascending: false })
              .limit(1)
              .single();
            
            if (savedReading) {
              const normalizedConfidence = typeof scan.confidenceScore === 'number'
                ? Math.min(scan.confidenceScore / 100, 0.99)
                : 0.88;

              const lightingScore = typeof luxQuality?.signalQuality === 'number'
                ? Math.min(luxQuality.signalQuality, 0.99)
                : normalizedConfidence;

              await onSaveToParticipant(savedReading.id, {
                signal_quality_score: normalizedConfidence,
                lighting_score: lightingScore,
                motion_stability_score: normalizedConfidence,
                device_id: 'web-app'
              });
            }
          }
          
          // Direct circadian processing - primary method
          if (circadian?.processRppgData) {
            setIsProcessingCircadian(true);
            console.log('🌊 Starting direct circadian processing after scan save...');
            
            toast({
              title: "Processing Circadian Data",
              description: "Calculating your RAI score...",
            });
            
            try {
              await circadian.processRppgData(scan.finalScanResults);
              console.log('✅ Circadian processing completed successfully');
              
              toast({
                title: "Circadian Analysis Complete",
                description: "Your RAI score has been updated.",
              });
            } catch (error) {
              console.error('❌ Circadian processing failed:', error);
              toast({
                variant: "destructive",
                title: "Circadian Processing Error",
                description: "Failed to update RAI score. Please try again.",
              });
            } finally {
              setIsProcessingCircadian(false);
            }
          }
          
          // Dispatch event as fallback for other listeners
          window.dispatchEvent(new CustomEvent('save-scan-results', {
            detail: {
              scanResults: scan.finalScanResults,
              userId: actualUserId,
              timestamp: new Date().toISOString()
            }
          }));
        }
      }
    };

    // For AcuVital One, only show minimal completion message (no legacy VitalFusion sections)
    if (isAcuVitalOne) {
      // Fire confetti/sparkle on first render of results
      const triggerCelebration = () => {
        const duration = 2500;
        const end = Date.now() + duration;
        const colors = ['#002244', '#C5B358', '#22c55e', '#3b82f6'];
        const frame = () => {
          confetti({
            particleCount: 3,
            angle: 60,
            spread: 55,
            origin: { x: 0, y: 0.7 },
            colors,
          });
          confetti({
            particleCount: 3,
            angle: 120,
            spread: 55,
            origin: { x: 1, y: 0.7 },
            colors,
          });
          if (Date.now() < end) requestAnimationFrame(frame);
        };
        // Big initial burst
        confetti({
          particleCount: 80,
          spread: 100,
          origin: { y: 0.6 },
          colors,
        });
        frame();
      };
      // Use a ref-flag so it only fires once per scan completion
      const currentScanId = scan.finalScanResults?.storedScanId || scan.finalScanResults?.scanId || 'unknown';
      if (lastCelebratedScanIdRef.current !== currentScanId) {
        lastCelebratedScanIdRef.current = currentScanId;
        setTimeout(triggerCelebration, 300);
      }

      return (
        <div className="w-full space-y-6">
          {/* Pipeline Progress Indicator (shown during processing) */}
          {acuVitalProgress && (
            <div className="p-4 rounded-xl border border-united-gold/30 bg-united-navy/5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-united-navy">Processing Pipeline</span>
                <span className="text-xs text-muted-foreground">{Math.round(acuVitalProgress.progress * 100)}%</span>
              </div>
              <Progress value={acuVitalProgress.progress * 100} className="h-2 mb-2" />
              <p className="text-xs text-muted-foreground">{acuVitalProgress.message}</p>
            </div>
          )}
          
          <div className="p-6 rounded-xl border border-green-300 bg-green-50/50 text-center relative overflow-hidden">
            {/* Success animation glow */}
            <div className="absolute inset-0 bg-gradient-to-r from-green-200/0 via-green-200/30 to-green-200/0 animate-pulse" />
            
            <div className="relative z-10">
              <div className="flex items-center justify-center gap-2 mb-3">
                <div className="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center animate-scale-in">
                  <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-xl font-semibold text-green-700">Scan Complete!</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Your AcuVital One scan has been processed. View your results in the panels below.
              </p>
              <button
                onClick={handleResetScan}
                className="px-4 py-2 bg-united-navy text-white rounded-lg hover:bg-united-navy/90 transition-colors"
              >
                Start New Scan
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full space-y-6">
        <ScanResults
          scanResults={scan.finalScanResults}
          historicalReadings={historicalReadings}
          confidenceScore={scan.confidenceScore}
          referenceRanges={referenceRanges}
          getBiomarkerInterpretation={getBiomarkerInterpretation}
          countAbnormalValues={countAbnormalValues}
          onReset={handleResetScan}
          onSave={handleSaveClick}
          isSaved={scan.isSaved || hasSaved}
          onExportPDF={handleExportPDF}
          onShareByEmail={handleShareByEmail}
          onShareByWhatsApp={handleShareByWhatsApp}
          userId={actualUserId}
          hideCalibration={hideCalibration}
        />
      </div>
    );
  }

  // Check if scan is in extended processing mode (>60s due to low SNR)
  const isExtendedProcessing = scan.scanStatus === 'scanning' && scan.progress >= 100;

  // Main scanning interface with persistent video background
  return (
    <div className="w-full h-full flex items-start justify-center min-h-[400px] p-4 overflow-y-auto">
      {/* Container with horizontal layout on desktop, vertical on mobile - UA Themed */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start justify-center gap-4 sm:gap-6 w-full max-w-4xl px-4 sm:px-0 rounded-2xl border-2 border-[hsl(var(--united-navy))]/20 dark:border-[hsl(var(--united-gold))]/30 bg-gradient-to-br from-white/80 to-[hsl(var(--united-blue-muted))]/20 dark:from-[hsl(var(--united-navy))]/30 dark:to-background p-4 sm:p-6 shadow-lg">
        
        {/* LEFT: SCAN AREA */}
        <div className="relative w-full sm:w-auto flex-shrink-0">
          <div 
            className={`relative bg-black rounded-2xl overflow-hidden border-4 shadow-2xl ${
              scan.scanStatus === 'scanning' 
                ? 'border-red-500 ring-4 ring-red-500/30' 
                : 'border-[hsl(var(--united-navy))] dark:border-[hsl(var(--united-gold))] ring-4 ring-[hsl(var(--united-navy))]/20 dark:ring-[hsl(var(--united-gold))]/20'
            }`}
            style={{ 
              aspectRatio: "3/4", 
              width: "100%",
              maxWidth: "320px",
              margin: "0 auto"
            }}
          >
            {/* PERSISTENT VIDEO BACKGROUND - Never unmounts */}
            <PersistentVideoBackground
              videoRef={camera.videoRef}
              canvasRef={camera.canvasRef}
              hasPermission={camera.hasPermission}
              isScanning={scan.scanStatus === 'scanning'}
              scanMode={scanMode}
            />
            
            {/* Only error overlays go inside scan area */}
            {(scan.scanStatus === 'idle' || scan.scanStatus === 'error') && 
             (camera.hasPermission !== true || scan.faceDetectionError) && (
              <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none" />
            )}

            {/* MOBILE: Compact overlay INSIDE camera frame - no scrolling required */}
            {isMobile && (scan.scanStatus === 'idle' || scan.scanStatus === 'error') && (
              <div className="absolute bottom-0 left-0 right-0 z-20 p-2">
                <ScanIdle 
                  startScan={handleStartScan}
                  hasPermission={camera.hasPermission}
                  faceDetectionError={scan.faceDetectionError}
                  videoRef={camera.videoRef}
                  canvasRef={camera.canvasRef}
                  scanMode={scanMode}
                  onScanModeChange={handleScanModeChange}
                  isOverlay={true}
                  isSwitchingCamera={camera.isSwitchingCamera}
                />
              </div>
            )}
          </div>

          {/* OD values - below camera frame */}
          {scan.scanStatus === 'scanning' && (() => {
            const latestOd = {
              R: scan.liveOds.R && scan.liveOds.R.length > 0 ? scan.liveOds.R[scan.liveOds.R.length - 1].toFixed(3) : '0.000',
              G: scan.liveOds.G && scan.liveOds.G.length > 0 ? scan.liveOds.G[scan.liveOds.G.length - 1].toFixed(3) : '0.000',
              B: scan.liveOds.B && scan.liveOds.B.length > 0 ? scan.liveOds.B[scan.liveOds.B.length - 1].toFixed(3) : '0.000',
              Y: scan.liveOds.Y && scan.liveOds.Y.length > 0 ? scan.liveOds.Y[scan.liveOds.Y.length - 1].toFixed(3) : '0.000'
            };
            
            return (
              <div className="w-full max-w-xs mx-auto mt-3">
                <div className="bg-black/90 text-white px-3 py-2 rounded-lg">
                  <div className="grid grid-cols-4 gap-2 text-xs">
                    <div className="text-center">
                      <div className="text-red-400 font-bold">R</div>
                      <div>{latestOd.R}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-green-400 font-bold">G</div>
                      <div>{latestOd.G}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-blue-400 font-bold">B</div>
                      <div>{latestOd.B}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-yellow-400 font-bold">Y</div>
                      <div>{latestOd.Y}</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Blink Detection Message */}
          <BlinkDetectionMessage
            isScanning={scan.scanStatus === 'scanning'}
            blinkCount={scan.blinkCount || 0}
            minimumBlinks={2}
            hasMinimumBlinks={scan.hasMinimumBlinks || false}
            displayDuration={20000}
          />
        </div>

        {/* RIGHT: Status badges and controls - OUTSIDE scan area (desktop only, mobile uses overlay) */}
        <div className={`flex-shrink-0 w-full sm:w-auto sm:p-4 sm:rounded-xl sm:border-2 sm:border-[hsl(var(--united-navy))]/20 dark:sm:border-[hsl(var(--united-gold))]/30 sm:bg-white/90 dark:sm:bg-[hsl(var(--united-navy))]/80 sm:backdrop-blur-sm sm:shadow-md ${isMobile && (scan.scanStatus === 'idle' || scan.scanStatus === 'error') ? 'hidden' : ''}`}>
          {(scan.scanStatus === 'idle' || scan.scanStatus === 'error') && !isMobile ? (
            <ScanIdle 
              startScan={handleStartScan}
              hasPermission={camera.hasPermission}
              faceDetectionError={scan.faceDetectionError}
              videoRef={camera.videoRef}
              canvasRef={camera.canvasRef}
              scanMode={scanMode}
              onScanModeChange={handleScanModeChange}
              isSwitchingCamera={camera.isSwitchingCamera}
            />
          ) : scan.scanStatus === 'scanning' ? (
            <ScanInProgress
              scanStatus="scanning"
              progress={scan.progress}
              timeRemaining={scan.timeRemaining}
              confidenceScore={scan.confidenceScore}
              faceDetected={scan.faceDetected}
              onStop={handleStopScan}
              onRetake={handleResetScan}
              onSave={scan.saveScanResults}
              luxQuality={luxQuality}
              isMonitoring={scan.scanStatus === 'scanning'}
              lightingQuality={lightingMonitor.currentQuality}
              elapsedSeconds={lightingMonitor.elapsedSeconds}
              recommendedDuration={lightingMonitor.recommendedDuration}
              currentVitals={{
                heartRate: scan.currentVitals.heartRate,
                bloodPressure: {
                  systolic: scan.currentVitals.systolicBP,
                  diastolic: scan.currentVitals.diastolicBP
                },
                respirationRate: scan.currentVitals.respirationRate,
                spO2: scan.currentVitals.oxygenSaturation,
                temperature: scan.currentVitals.temperature,
                hrv: scan.currentVitals.hrv,
                sdnn: scan.currentVitals.sdnn,
                rmssd: scan.currentVitals.rmssd,
                lfhf: scan.currentVitals.lfhf
              }}
              currentBiomarkers={{
                hemoglobin: scan.currentBiomarkers.hemoglobin,
                hematocrit: scan.currentBiomarkers.hematocrit,
                bloodGlucose: scan.currentBiomarkers.bloodGlucose,
                totalCholesterol: scan.currentBiomarkers.totalCholesterol,
                hbA1c: scan.currentBiomarkers.hbA1c
              }}
              currentRiskScores={{
                cardiac: scan.currentRiskScores.cardiovascular,
                cardiovascular: scan.currentRiskScores.cardiovascular,
                diabetes: scan.currentRiskScores.diabetes,
                stress: scan.currentRiskScores.stress,
                metabolic: 15.5,
                overall: scan.currentRiskScores.overall
              }}
              liveOds={{
                R: scan.liveOds.R || [],
                G: scan.liveOds.G || [],
                B: scan.liveOds.B || [],
                Y: scan.liveOds.Y || []
              }}
            />
          ) : null}
        </div>
      </div>

      {/* Processing state - when scan complete but results still being processed */}
      {/* Hide if AcuVital progress is null (pipeline complete) or finalScanResults exists */}
      {scan.scanStatus === 'complete' && !scan.finalScanResults && acuVitalProgress !== null && (
        <div className="w-full h-full min-h-[400px] flex items-center justify-center">
          <div className="text-center space-y-4 p-8 bg-card rounded-2xl border shadow-lg">
            <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
            <div className="text-lg font-semibold text-foreground">Processing Scan Results...</div>
            {acuVitalProgress && (
              <div className="text-sm text-muted-foreground capitalize">
                {acuVitalProgress.stage.replace('_', ' ')}: {acuVitalProgress.message}
              </div>
            )}
            <Progress value={acuVitalProgress?.progress * 100 || 0} className="w-48 mx-auto" />
            <p className="text-xs text-amber-600 dark:text-amber-400 max-w-xs mt-2">
              Additional processing time may be due to poor lighting or low signal quality (SNR).
            </p>
          </div>
        </div>
      )}

      {/* Fallback reset button - for error or unexpected states only */}
      {scan.scanStatus === 'error' && (
        <div className="w-full h-full min-h-[400px] flex items-center justify-center">
          <div className="text-center space-y-4 p-8 bg-card rounded-2xl border shadow-lg">
            <div className="text-lg font-medium text-foreground">An error occurred</div>
            <Button onClick={handleResetScan} variant="outline">
              Reset and Try Again
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
