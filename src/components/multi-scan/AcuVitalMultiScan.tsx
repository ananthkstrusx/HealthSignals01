/**
 * AcuVital Multi-Scan Component
 * 
 * Replaces VitalFusion-based SpectraSenseScan for multi-participant scanning.
 * Uses the AcuVital One rPPG pipeline (RFC-001 compliant).
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { HeartPulse, AlertCircle, Video } from 'lucide-react';
import { useParticipantManagement } from '@/hooks/multi-scan/useParticipantManagement';
import { useParticipantScans } from '@/hooks/multi-scan/useParticipantScans';
import { SimpleScanInterface } from '@/components/biomarkers/scan/SimpleScanInterface';
import { ScanModeToggle } from '@/components/acuvital/ui/ScanModeToggle';
import type { ScanMode } from '@/components/biomarkers/scan/SimpleScanInterface';

interface AcuVitalMultiScanProps {
  userId: string;
}

export const AcuVitalMultiScan: React.FC<AcuVitalMultiScanProps> = ({ userId }) => {
  const { participants, fetchParticipants, isLoading } = useParticipantManagement(userId);
  const [selectedParticipant, setSelectedParticipant] = useState<string>('');
  const [scanMode, setScanMode] = useState<ScanMode>('uncalibrated');
  const { createScan } = useParticipantScans(selectedParticipant);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  const handleScanComplete = async (results: any) => {
    console.log('✅ AcuVital One scan completed for participant:', selectedParticipant);
    
    // Get the stored scan ID from the pipeline output
    const storedScanId = results?.storedScanId;
    if (storedScanId && selectedParticipant) {
      console.log('📝 Linking AcuVital scan to participant:', { storedScanId, selectedParticipant });
      // The scan linkage will be handled via onSaveToParticipant callback
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <HeartPulse className="h-5 w-5 animate-pulse mr-2 text-[hsl(var(--united-gold))]" />
            <span>Loading participants...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (participants.length === 0) {
    return (
      <Card className="border-[hsl(var(--united-gold))]/30">
        <CardHeader className="bg-gradient-to-r from-[hsl(var(--united-blue-muted))]/20 to-background">
          <CardTitle className="flex items-center gap-2 text-[hsl(var(--united-navy))] dark:text-[hsl(var(--united-gold))]">
            <HeartPulse className="h-5 w-5 text-[hsl(var(--united-gold))]" />
            AcuVital One Scan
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
      <Card className="border-[hsl(var(--united-gold))]/30">
        <CardHeader className="bg-gradient-to-r from-[hsl(var(--united-blue-muted))]/20 to-background">
          <CardTitle className="flex items-center gap-2 text-[hsl(var(--united-navy))] dark:text-[hsl(var(--united-gold))]">
            <Video className="h-5 w-5 text-[hsl(var(--united-gold))]" />
            SpectraSense Scan
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Capture vital signals using AcuVital One rPPG technology
          </CardDescription>
          
          {/* Scan Mode Toggle - consistent with AcuVital One standalone */}
          <ScanModeToggle
            mode={scanMode}
            onModeChange={setScanMode}
            hasCalibrationData={false}
            className="mt-4 border-[hsl(var(--united-gold))]/30 bg-card"
          />
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="participant">Select Participant</Label>
            <Select value={selectedParticipant} onValueChange={setSelectedParticipant}>
              <SelectTrigger id="participant" className="border-[hsl(var(--united-gold))]/30">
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
              userId={userId}
              loggedInUserId={userId}
              onScanComplete={handleScanComplete}
              hideCalibration={true}
              scanMode={scanMode}
              isAcuVitalOne={true}
              onSaveToParticipant={async (scanId, metadata) => {
                // scanId here is now the acuvital_scans.id from the pipeline
                if (selectedParticipant && scanId) {
                  console.log('📝 Creating participant scan link:', { participantId: selectedParticipant, acuvitalScanId: scanId });
                  await createScan(scanId, metadata);
                }
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};
