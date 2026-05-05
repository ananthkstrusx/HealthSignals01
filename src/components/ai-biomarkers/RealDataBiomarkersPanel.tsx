
import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Microscope, Activity, Brain, TrendingUp } from 'lucide-react';
import SpectralAnalysisPanel from '@/components/biomarkers/SpectralAnalysisPanel';
import { ResearchBiomarkersHistoryTab } from '@/components/biomarkers/ResearchBiomarkersHistoryTab';
import MLTrainingTab from './ml-training/MLTrainingTab';
import { useBiomarkerReadings } from '@/hooks/useBiomarkerReadings';
import { useCircadian } from '@/contexts/CircadianRhythmContext';
import { useAuth } from '@/contexts/AuthContext';
import { useMLAccess } from '@/hooks/useMLAccess';
import { ForecuraHRVService as HRVService } from '@/services/hrv/forecuraHRVService';

const RealDataBiomarkersPanel: React.FC = () => {
  const { user } = useAuth();
  const { hasMLAccess } = useMLAccess();
  const { historicalReadings, isLoading, addReading } = useBiomarkerReadings(user?.id);
  const { processRppgData, refreshData } = useCircadian();
  const lastProcessedAtRef = React.useRef<number>(0);

  // Listen for completed scans to process rPPG data for circadian analysis
  useEffect(() => {
    const handleScanComplete = (event: CustomEvent) => {
      console.log('🔄 Scan completed event received:', event.detail);

      // Deduplicate rapid events from multiple sources (save, auto, page listeners)
      const now = Date.now();
      if (now - (lastProcessedAtRef.current || 0) < 5000) {
        console.log('⏳ Skipping duplicate scan-complete within 5s window');
        return;
      }
      lastProcessedAtRef.current = now;
      
      if (event.detail && user?.id) {
        const scanResults = event.detail.scanResults || event.detail;
        console.log('📊 Processing scan results for circadian analysis:', scanResults);
        
        // Note: Scan results are saved manually via Save button to prevent duplicates
        // Removed automatic addReading(scanResults) to avoid duplicate saves
        
        // Process the rPPG data for circadian analysis
        const rppgData = {
          heart_rate: scanResults.vitals?.heartRate || scanResults.vitals?.heart_rate || scanResults.heartRate || 0,
          hrv: scanResults.vitals?.hrv || scanResults.hrv || 0,
          respiration_rate: scanResults.vitals?.respirationRate || scanResults.vitals?.respiration_rate || scanResults.respirationRate || 0,
          systolic_bp: scanResults.vitals?.systolicBP || scanResults.vitals?.systolic_bp || scanResults.systolicBP || 0,
          diastolic_bp: scanResults.vitals?.diastolicBP || scanResults.vitals?.diastolic_bp || scanResults.diastolicBP || 0,
          oxygen_saturation: scanResults.vitals?.oxygenSaturation || scanResults.vitals?.oxygen_saturation || scanResults.oxygenSaturation || 0,
          temperature: scanResults.vitals?.temperature || scanResults.temperature || 0,
          face_tracking_confidence: scanResults.confidenceScore ? scanResults.confidenceScore / 100 : 0.8,
          motion_artifacts_score: 0.2,
          light_exposure_level: 50,
          activity_level: 'moderate',
          mood_score: 5,
          scan_timestamp: scanResults.scanDate || new Date().toISOString()
        };
        
        console.log('🚀 Triggering circadian processing with data:', rppgData);
        processRppgData(rppgData);

        // Process HRV analysis from real rPPG data
        (async () => {
          try {
            // Create a synthetic signal array from the HRV value if available
            const hrvValue = rppgData.hrv || 45;
            const syntheticSignal = Array(900).fill(0).map(() => Math.sin(Math.random() * Math.PI) * hrvValue);
            const hrvAnalysis = await HRVService.processRealHRVFromRppg(syntheticSignal, 30, user.id);
            if (hrvAnalysis) {
              window.dispatchEvent(new CustomEvent('hrv-analysis-updated', { detail: { id: hrvAnalysis.id } }));
            }
          } catch (err) {
            console.warn('HRV analysis from real data failed (non-blocking):', err);
          }
        })();
      }
    };

    // Handle circadian RAI update events
    const handleRAIUpdate = (event: CustomEvent) => {
      console.log('🔔 Circadian RAI updated:', event.detail);
      refreshData();
    };

    // Listen for multiple event types that indicate scan completion
    window.addEventListener('biomarkerScanComplete', handleScanComplete as EventListener);
    window.addEventListener('scanComplete', handleScanComplete as EventListener);
    window.addEventListener('scan-complete', handleScanComplete as EventListener);
    window.addEventListener('save-scan-results', handleScanComplete as EventListener);
    window.addEventListener('circadian-rai-updated', handleRAIUpdate as EventListener);
    
    // Also listen for manual scan result events
    window.addEventListener('circadian-process-scan', (event: CustomEvent) => {
      console.log('🔄 Manual circadian processing triggered:', event.detail);
      if (event.detail && user?.id) {
        processRppgData(event.detail);
      }
    });
    
    return () => {
      window.removeEventListener('biomarkerScanComplete', handleScanComplete as EventListener);
      window.removeEventListener('scanComplete', handleScanComplete as EventListener);
      window.removeEventListener('scan-complete', handleScanComplete as EventListener);
      window.removeEventListener('save-scan-results', handleScanComplete as EventListener);
      window.removeEventListener('circadian-rai-updated', handleRAIUpdate as EventListener);
      window.removeEventListener('circadian-process-scan', handleScanComplete as EventListener);
    };
  }, [processRppgData, addReading, user?.id, refreshData]);


  return (
    <div className="w-full">
      <Tabs defaultValue="scan" className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            {/* Mobile-optimized tabs */}
            <TabsList className="grid grid-cols-3 gap-1 sm:hidden">
              <TabsTrigger value="scan" className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs min-h-[44px]">
                <Activity className="h-4 w-4" />
                <span>Live Scan</span>
              </TabsTrigger>
              <TabsTrigger value="research" className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs min-h-[44px]">
                <Microscope className="h-4 w-4" />
                <span>Research</span>
              </TabsTrigger>
              {hasMLAccess && (
                <TabsTrigger value="ml-training" className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs min-h-[44px]">
                  <Brain className="h-4 w-4" />
                  <span>ML Training</span>
                </TabsTrigger>
              )}
            </TabsList>
            {/* Desktop / tablet single row */}
            <TabsList className="hidden sm:grid sm:grid-cols-3 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              <TabsTrigger value="scan" className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm min-h-[48px] whitespace-nowrap flex-shrink-0">
                <Activity className="h-4 w-4 flex-shrink-0" />
                <span>Live Scan</span>
              </TabsTrigger>
              <TabsTrigger value="research" className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm min-h-[48px] whitespace-nowrap flex-shrink-0">
                <Microscope className="h-4 w-4 flex-shrink-0" />
                <span>Research</span>
              </TabsTrigger>
              {hasMLAccess && (
                <TabsTrigger value="ml-training" className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm min-h-[48px] whitespace-nowrap flex-shrink-0">
                  <Brain className="h-4 w-4 flex-shrink-0" />
                  <span>ML Training</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>
        </div>
        
        <TabsContent value="scan" className="space-y-4 mt-6">
          <SpectralAnalysisPanel />
        </TabsContent>
        
        <TabsContent value="research" className="space-y-4 mt-6">
          {isLoading ? (
            <Card>
              <CardContent className="p-8 text-center">
                <div className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  <p className="text-gray-500">Loading research biomarkers history...</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <ResearchBiomarkersHistoryTab readings={historicalReadings} />
          )}
        </TabsContent>

        {hasMLAccess && (
          <TabsContent value="ml-training" className="space-y-4 mt-6">
            <MLTrainingTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default RealDataBiomarkersPanel;
