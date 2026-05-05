import { useCallback } from 'react';
import { useSpectralPanels } from '../context/useSpectralPanels';
import { SimpleScanInterface } from '@/components/biomarkers/scan/SimpleScanInterface';
import ODSignalEnhancer from '@/components/biomarkers/ai/ODSignalEnhancer';

export function SpectralScanPanel() {
  const { 
    userId, 
    isScanCompleted, 
    setIsScanCompleted, 
    currentODSignals, 
    setCurrentODSignals, 
    videoRef, 
    setVideoRef 
  } = useSpectralPanels();

  const handleScanComplete = useCallback((results: any) => {
    console.log('🎯 Scan completed - user can now review results and save manually');
    setIsScanCompleted(true);
  }, [setIsScanCompleted]);

  const handleODSignalsUpdate = useCallback((signals: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  }) => {
    setCurrentODSignals(signals);
  }, [setCurrentODSignals]);

  const handleVideoRefUpdate = useCallback((ref: React.RefObject<HTMLVideoElement>) => {
    setVideoRef(ref);
  }, [setVideoRef]);

  return (
    <div className="transform-gpu space-y-4">
      <SimpleScanInterface 
        userId={userId} 
        onScanComplete={handleScanComplete}
        onODSignalsUpdate={handleODSignalsUpdate}
        onVideoRefUpdate={handleVideoRefUpdate}
        isAcuVitalOne={true}
      />
      
      {/* Enhanced OD Signal Processing Module - Only shows after scan completion */}
      {isScanCompleted && currentODSignals && videoRef && (
        <ODSignalEnhancer
          rawOdSignals={currentODSignals}
          videoRef={videoRef}
          fitzpatrickType="III"
          onEnhancedSignals={(enhanced) => {
            console.log('Enhanced OD signals received:', enhanced.qualityMetrics);
          }}
        />
      )}
    </div>
  );
}
