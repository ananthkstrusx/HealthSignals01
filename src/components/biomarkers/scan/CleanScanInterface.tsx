import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCleanCamera } from '@/hooks/useCleanCamera';
import { useStreamPersistentScanLogic } from '@/hooks/useStreamPersistentScanLogic';
import { useLightingQualityMonitor } from '@/hooks/biomarkers/useLightingQualityMonitor';
import { ScanIdle } from './ScanIdle';
import { ScanInProgress } from './ScanInProgress';
import { ScanResults } from './ScanResults';
import { PersistentVideoBackground } from './PersistentVideoBackground';
import { BlinkDetectionMessage } from './BlinkDetectionMessage';
import { LightingQualityIndicator } from '@/components/biomarkers/forecura/LightingQualityIndicator';
import { PreScanContextQuestionnaire, ExtendedContextProfile } from '@/components/acuvital/PreScanContextQuestionnaire';

interface CleanScanInterfaceProps {
  userId?: string;
  onScanComplete?: (results: any) => void;
}

export const CleanScanInterface: React.FC<CleanScanInterfaceProps> = ({ 
  userId, 
  onScanComplete 
}) => {
  const camera = useCleanCamera();
  const [showContextQuestionnaire, setShowContextQuestionnaire] = useState(false);
  const [scanContext, setScanContext] = useState<ExtendedContextProfile | null>(null);
  
  const scan = useStreamPersistentScanLogic({ 
    userId, 
    onComplete: onScanComplete,
    ensureVideoPlaying: camera.ensureVideoPlayback,
    videoElement: camera.videoRef.current || undefined,
    scanContext: scanContext || undefined
  });

  // Lighting quality monitoring for intelligent scan duration
  const lightingMonitor = useLightingQualityMonitor({
    videoElement: camera.videoRef.current,
    canvasElement: camera.canvasRef.current,
    isScanning: scan.scanStatus === 'scanning',
    biomarkerMode: true, // AI Biomarkers mode requires minimum 45s
    onDurationChange: (newDuration) => {
      console.log('📊 Adaptive scan duration updated:', newDuration);
    },
    onQualityChange: (quality) => {
      console.log('💡 Lighting quality update:', quality.class, 'SNR:', quality.snr);
    }
  });

  const handleStartScan = async () => {
    console.log('🚀 Starting clean scan - showing context questionnaire...');
    setShowContextQuestionnaire(true);
  };

  const handleContextComplete = async (context: ExtendedContextProfile) => {
    console.log('📋 Pre-scan context collected:', context);
    setScanContext(context);
    setShowContextQuestionnaire(false);
    
    // Now actually start the scan with context
    const videoReady = await camera.ensureVideoPlayback();
    if (!videoReady) {
      console.warn('⚠️ Video not ready, but continuing scan...');
    }
    
    scan.startScan();
  };

  const handleContextSkip = async () => {
    console.log('⏭️ Pre-scan context skipped - using defaults');
    const defaultContext: ExtendedContextProfile = {
      timeOfDay: (() => {
        const hour = new Date().getHours();
        if (hour < 6) return 'night';
        if (hour < 12) return 'morning';
        if (hour < 18) return 'afternoon';
        return 'evening';
      })(),
      stressLevel: 'moderate',
      hydrationLevel: 'normal',
      recentMeal: false,
      recentExercise: false,
      caffeineIntake: false
    };
    setScanContext(defaultContext);
    setShowContextQuestionnaire(false);
    
    const videoReady = await camera.ensureVideoPlayback();
    if (!videoReady) {
      console.warn('⚠️ Video not ready, but continuing scan...');
    }
    
    scan.startScan();
  };

  const handleStopScan = () => {
    console.log('🛑 Stopping scan...');
    scan.stopScan();
  };

  const handleResetScan = () => {
    console.log('🔄 Resetting scan...');
    scan.resetScan();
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
          onSave={scan.saveScanResults}
          isSaved={scan.isSaved}
          onExportPDF={handleExportPDF}
          onShareByEmail={handleShareByEmail}
          onShareByWhatsApp={handleShareByWhatsApp}
        />
      </div>
    );
  }

  // Main scanning interface with persistent video background
  return (
    <div className="w-full h-full flex items-center justify-center min-h-[500px]">
      {/* Container with camera frame */}
      <div className="flex flex-col items-center space-y-6 w-full">
        <div className="relative w-full max-w-[320px] sm:max-w-[360px] md:max-w-[400px] mx-auto px-4 sm:px-0">
          <div 
            className={`relative bg-black rounded-2xl overflow-hidden border-4 shadow-2xl ${
              scan.scanStatus === 'scanning' ? 'border-red-500' : 'border-blue-500'
            }`}
            style={{ 
              aspectRatio: "1/1", 
              width: "100%",
              height: "auto"
            }}
          >
            {/* PERSISTENT VIDEO BACKGROUND - Never unmounts */}
            <PersistentVideoBackground
              videoRef={camera.videoRef}
              canvasRef={camera.canvasRef}
              hasPermission={camera.hasPermission}
              isScanning={scan.scanStatus === 'scanning'}
            />
            
            {/* STATE-BASED UI OVERLAYS */}
            {scan.scanStatus === 'idle' && (
              <ScanIdle 
                startScan={handleStartScan}
                hasPermission={camera.hasPermission}
              />
            )}

            {scan.scanStatus === 'scanning' && (
              <ScanInProgress
                scanStatus="scanning"
                progress={scan.progress}
                timeRemaining={scan.timeRemaining}
                confidenceScore={scan.confidenceScore}
                onStop={handleStopScan}
                onRetake={handleResetScan}
                onSave={scan.saveScanResults}
                faceCoverageValid={scan.faceCoverageValid}
                currentVitals={{
                  heartRate: scan.currentVitals.heartRate,
                  bloodPressure: {
                    systolic: scan.currentVitals.systolicBP,
                    diastolic: scan.currentVitals.diastolicBP
                  },
                  respirationRate: scan.currentVitals.respirationRate,
                  spO2: scan.currentVitals.oxygenSaturation,
                  temperature: scan.currentVitals.temperature,
                  hrv: scan.currentVitals.hrv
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
            )}
            
            {/* Lighting Quality Indicator - Non-intrusive bottom position */}
            <LightingQualityIndicator
              quality={lightingMonitor.currentQuality}
              isScanning={scan.scanStatus === 'scanning'}
              elapsedSeconds={lightingMonitor.elapsedSeconds}
              recommendedDuration={lightingMonitor.recommendedDuration}
            />
          </div>
        </div>

        {/* Progress bar + OD values - OUTSIDE camera frame */}
        {scan.scanStatus === 'scanning' && (() => {
          const latestOd = {
            R: scan.liveOds.R && scan.liveOds.R.length > 0 ? scan.liveOds.R[scan.liveOds.R.length - 1].toFixed(3) : '0.000',
            G: scan.liveOds.G && scan.liveOds.G.length > 0 ? scan.liveOds.G[scan.liveOds.G.length - 1].toFixed(3) : '0.000',
            B: scan.liveOds.B && scan.liveOds.B.length > 0 ? scan.liveOds.B[scan.liveOds.B.length - 1].toFixed(3) : '0.000',
            Y: scan.liveOds.Y && scan.liveOds.Y.length > 0 ? scan.liveOds.Y[scan.liveOds.Y.length - 1].toFixed(3) : '0.000'
          };
          
          return (
            <div className="w-full max-w-[320px] sm:max-w-[360px] md:max-w-[400px] mx-auto px-4 sm:px-0">
              <div className="bg-black/90 text-white px-3 py-2 sm:px-4 sm:py-3 rounded-lg">
                <div className="flex justify-between items-center mb-1.5 sm:mb-2">
                  <span className="text-xs sm:text-sm font-medium">Scan progress...</span>
                  <span className="text-xs sm:text-sm font-bold">{scan.timeRemaining}s</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2 mb-2">
                  <div 
                    className="bg-red-500 h-2 rounded-full transition-all"
                    style={{ width: `${scan.progress}%` }}
                  />
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs sm:text-sm">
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

        {/* Blink Detection Message - Shows for first 20 seconds */}
        <BlinkDetectionMessage
          isScanning={scan.scanStatus === 'scanning'}
          blinkCount={scan.blinkCount || 0}
          minimumBlinks={2}
          hasMinimumBlinks={scan.hasMinimumBlinks || false}
          displayDuration={20000}
        />
      </div>

      {/* Pre-Scan Context Questionnaire */}
      <PreScanContextQuestionnaire
        isOpen={showContextQuestionnaire}
        onComplete={handleContextComplete}
        onSkip={handleContextSkip}
      />

      {/* Fallback reset button */}
      {scan.scanStatus !== 'idle' && scan.scanStatus !== 'scanning' && (
        <div className="w-full h-full min-h-[600px] flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="text-lg font-medium">Initializing...</div>
            <Button onClick={handleResetScan} variant="outline">
              Reset
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
