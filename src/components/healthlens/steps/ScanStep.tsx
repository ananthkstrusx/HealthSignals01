import { useState } from 'react';
import { SimpleScanInterface } from '@/components/biomarkers/scan/SimpleScanInterface';
import { ScanModeToggle, type ScanMode } from '@/components/acuvital/ui/ScanModeToggle';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { HeartPulse, Eye, RotateCcw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface ScanStepProps {
  onComplete: () => void;
  onViewResults?: () => void;
  isCalibrated: boolean;
}

export function ScanStep({ onComplete, onViewResults, isCalibrated }: ScanStepProps) {
  const { user } = useAuth();
  const [scanMode, setScanMode] = useState<ScanMode>(isCalibrated ? 'calibrated' : 'uncalibrated');
  const [scanDone, setScanDone] = useState(false);

  const handleScanComplete = (results: any) => {
    console.log('🎯 HealthLens ScanStep: scan completed');
    setScanDone(true);
  };

  const handleRetake = () => {
    setScanDone(false);
  };

  if (scanDone) {
    return (
      <Card className="border-[hsl(var(--united-navy))]/20 shadow-lg">
        <CardHeader className="bg-[hsl(var(--united-navy))] text-white rounded-t-lg py-4">
          <div className="flex items-center gap-3">
            <HeartPulse className="h-6 w-6 text-[hsl(var(--united-gold))]" />
            <div>
              <CardTitle className="text-lg">Scan Complete</CardTitle>
              <CardDescription className="text-white/70">
                Your health scan has been processed successfully
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <p className="text-sm text-muted-foreground text-center">
            Your scan results are ready. You can view your results or take another scan.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={onViewResults || onComplete}
              className="flex-1 bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90 text-white min-h-[44px]"
            >
              <Eye className="h-4 w-4 mr-2" />
              View Results
            </Button>
            <Button
              variant="outline"
              onClick={handleRetake}
              className="flex-1 border-[hsl(var(--united-navy))]/30 min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Take New Scan
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="border-[hsl(var(--united-navy))]/20 shadow-lg">
        <CardHeader className="bg-[hsl(var(--united-navy))] text-white rounded-t-lg py-4">
          <div className="flex items-center gap-3">
            <HeartPulse className="h-6 w-6 text-[hsl(var(--united-gold))]" />
            <div>
              <CardTitle className="text-lg">SpectraSense Scan</CardTitle>
              <CardDescription className="text-white/70">
                AI-powered scan for comprehensive health assessment
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          {/* AI Calibration Mode Toggle */}
          <ScanModeToggle
            mode={scanMode}
            onModeChange={setScanMode}
            hasCalibrationData={isCalibrated}
            className="border-[hsl(var(--united-gold))]/30"
          />

          {/* SpectraSense Scan Interface */}
          <SimpleScanInterface
            userId={user?.id}
            onScanComplete={handleScanComplete}
            isAcuVitalOne={true}
            scanMode={scanMode}
          />
        </CardContent>
      </Card>
    </div>
  );
}
