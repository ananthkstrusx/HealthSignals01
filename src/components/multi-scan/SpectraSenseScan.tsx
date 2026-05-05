import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Activity, AlertCircle } from 'lucide-react';
import { useParticipantManagement } from '@/hooks/multi-scan/useParticipantManagement';
import { useParticipantScans } from '@/hooks/multi-scan/useParticipantScans';
import { SimpleScanInterface } from '@/components/biomarkers/scan/SimpleScanInterface';
import { CircadianService, CSVEngine, RAICalculator } from '@/services/circadianRhythmService';

interface SpectraSenseScanProps {
  userId: string;
}

export const SpectraSenseScan: React.FC<SpectraSenseScanProps> = ({ userId }) => {
  const { participants, fetchParticipants, isLoading } = useParticipantManagement(userId);
  const [selectedParticipant, setSelectedParticipant] = useState<string>('');
  const { createScan } = useParticipantScans(selectedParticipant);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  // Listen for scan completion and process circadian data in background
  useEffect(() => {
    const handleScanComplete = async (event: CustomEvent) => {
      console.log('🔄 Multi-scan complete, processing circadian data in background...', event.detail);
      
      if (event.detail?.results && selectedParticipant) {
        // Process circadian data in background (non-blocking)
        const processCircadianData = async () => {
          try {
            const now = new Date();
            const hour = now.getHours();
            const sessionType = hour <= 12 ? 'morning' : hour >= 18 ? 'evening' : 'midday';
            
            const rppgData = {
              heart_rate: event.detail.results.vitals?.heart_rate || 0,
              hrv: event.detail.results.vitals?.hrv || 0,
              respiration_rate: event.detail.results.vitals?.respiration_rate || 0,
              systolic_bp: event.detail.results.vitals?.systolic_bp || 0,
              diastolic_bp: event.detail.results.vitals?.diastolic_bp || 0,
              oxygen_saturation: event.detail.results.vitals?.oxygen_saturation || 0,
              temperature: event.detail.results.vitals?.temperature || 0
            };
            
            // Save circadian session
            const sessionData = {
              user_id: selectedParticipant,
              session_type: sessionType,
              session_timestamp: event.detail.timestamp || new Date().toISOString(),
              rppg_data: rppgData,
              face_tracking_confidence: event.detail.faceTrackingConfidence || event.detail.results?.confidenceScore || 0.5,
              motion_artifacts_score: event.detail.motionArtifacts || event.detail.results?.motionScore || 0.5,
              light_exposure_level: 60,
              activity_level: 'moderate',
              mood_score: 5,
              processing_status: 'processed'
            };
            
            const savedSession = await CircadianService.saveCircadianSession(sessionData);
            
            if (savedSession) {
              // Extract CSV
              const csvResult = await CSVEngine.extractCircadianSignature(
                selectedParticipant,
                rppgData,
                sessionType
              );
              
              if (csvResult) {
                // Calculate RAI
                const raiResult = await RAICalculator.calculateRAI(selectedParticipant, csvResult);
                console.log('✅ Circadian RAI calculated for participant:', selectedParticipant, raiResult);
              }
            }
          } catch (error) {
            console.error('❌ Error processing circadian data:', error);
          }
        };
        
        // Run in background without blocking UI
        processCircadianData();
      }
    };

    window.addEventListener('vitalfusion-scan-complete' as any, handleScanComplete);
    return () => {
      window.removeEventListener('vitalfusion-scan-complete' as any, handleScanComplete);
    };
  }, [selectedParticipant]);

  const handleScanComplete = () => {
    console.log('Scan completed for participant:', selectedParticipant);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Activity className="h-5 w-5 animate-spin mr-2 text-purple-600" />
            <span>Loading participants...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (participants.length === 0) {
    return (
      <Card className="border-purple-200 dark:border-purple-800">
        <CardHeader className="bg-gradient-to-r from-purple-50 to-violet-50 dark:from-purple-950/30 dark:to-violet-950/30">
          <CardTitle className="flex items-center gap-2 text-purple-900 dark:text-purple-100">
            <Activity className="h-5 w-5 text-purple-600" />
            VitalFusion AI Scan
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No participants registered yet. Please onboard participants first from the Onboarding tab.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 dark:border-purple-800">
        <CardHeader className="bg-gradient-to-r from-purple-50 to-violet-50 dark:from-purple-950/30 dark:to-violet-950/30">
          <CardTitle className="flex items-center gap-2 text-purple-900 dark:text-purple-100">
            <Activity className="h-5 w-5 text-purple-600" />
            VitalFusion AI Scan
          </CardTitle>
          <CardDescription className="text-purple-700 dark:text-purple-300">
            AI-powered biomarker scanning using VitalFusion technology - Auto-syncs to Senior Care Hub
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="participant">Select Participant</Label>
            <Select value={selectedParticipant} onValueChange={setSelectedParticipant}>
              <SelectTrigger id="participant">
                <SelectValue placeholder="Choose a participant to scan" />
              </SelectTrigger>
              <SelectContent>
                {participants.map((participant) => (
                  <SelectItem key={participant.id} value={participant.id}>
                    {participant.full_name} - {participant.scan_count} scans
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedParticipant && (
            <SimpleScanInterface 
              userId={selectedParticipant}
              isAcuVitalOne={true}
              onScanComplete={handleScanComplete}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};
