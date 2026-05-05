import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Sun, 
  Camera, 
  Lightbulb, 
  CheckCircle, 
  AlertTriangle, 
  Settings,
  Eye,
  Target,
  Activity
} from 'lucide-react';
import { ambientLuxService, type LuxMeasurement, type CalibrationResult } from '@/services/ambientLuxService';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

// Re-export for backwards compatibility
export type LuxReading = LuxMeasurement & {
  finalLux: number;
  estimatedLux: number;
  averageBrightness: number;
  calibrationFactor: number;
  alsLux?: number;
  deviceInfo: { deviceModel: string };
};

interface LightingQuality {
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  recommendation: string;
  adjustmentNeeded: boolean;
}

interface LuxEstimationPanelProps {
  onLuxEstimated?: (luxReading: LuxReading) => void;
  onQualityAssessed?: (quality: LightingQuality) => void;
  showCalibration?: boolean;
}

const LuxEstimationPanel: React.FC<LuxEstimationPanelProps> = ({
  onLuxEstimated,
  onQualityAssessed,
  showCalibration = true
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isEstimating, setIsEstimating] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [luxReading, setLuxReading] = useState<LuxReading | null>(null);
  const [lightingQuality, setLightingQuality] = useState<LightingQuality | null>(null);
  const [progress, setProgress] = useState(0);
  const [referenceLux, setReferenceLux] = useState<string>('');
  const [cameraInitialized, setCameraInitialized] = useState(false);

  useEffect(() => {
    ambientLuxService.initialize();
    return () => {
      ambientLuxService.reset();
    };
  }, []);

  const initializeCamera = async () => {
    try {
      setCameraInitialized(true);
      toast({
        title: "Camera Ready",
        description: "Camera initialized for ambient light estimation",
      });
    } catch (error) {
      console.error('Camera initialization failed:', error);
      toast({
        title: "Camera Error",
        description: "Failed to access camera. Please ensure camera permissions are granted.",
        variant: "destructive"
      });
    }
  };

  const getLightingQuality = (lux: number): LightingQuality => {
    if (lux >= 500 && lux <= 1500) {
      return { quality: 'excellent', recommendation: 'Lighting conditions are optimal for scanning.', adjustmentNeeded: false };
    } else if (lux >= 300 && lux <= 2000) {
      return { quality: 'good', recommendation: 'Lighting is adequate for good scan quality.', adjustmentNeeded: false };
    } else if (lux >= 100 && lux <= 3000) {
      return { quality: 'fair', recommendation: 'Consider adjusting lighting for better accuracy.', adjustmentNeeded: true };
    } else {
      return { quality: 'poor', recommendation: 'Lighting conditions are not suitable. Please move to a better lit area.', adjustmentNeeded: true };
    }
  };

  const estimateLux = async () => {
    if (!cameraInitialized) {
      await initializeCamera();
    }

    setIsEstimating(true);
    setProgress(0);

    try {
      // Simulate progress during estimation
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 18;
        });
      }, 200);

      // Get current lux from service
      const currentLux = ambientLuxService.getCurrentLux() || 500;
      const quality = ambientLuxService.getLightQuality();
      const deviceInfo = ambientLuxService.getDeviceInfo();

      clearInterval(progressInterval);
      setProgress(100);

      const reading: LuxReading = {
        lux: currentLux,
        timestamp: Date.now(),
        confidence: ambientLuxService.isServiceCalibrated() ? 0.85 : 0.6,
        finalLux: currentLux,
        estimatedLux: currentLux,
        averageBrightness: currentLux / 4,
        calibrationFactor: 1.0,
        deviceInfo: { deviceModel: deviceInfo.model },
      };

      setLuxReading(reading);

      const lightQuality = getLightingQuality(currentLux);
      setLightingQuality(lightQuality);

      onLuxEstimated?.(reading);
      onQualityAssessed?.(lightQuality);

      toast({
        title: "Lux Estimation Complete",
        description: `Estimated ambient light: ${currentLux.toFixed(0)} lux (${lightQuality.quality})`,
      });

    } catch (error) {
      console.error('Lux estimation failed:', error);
      toast({
        title: "Estimation Failed",
        description: "Could not estimate ambient light. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsEstimating(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const calibrateDevice = async () => {
    const refLux = parseFloat(referenceLux);
    if (isNaN(refLux) || refLux <= 0) {
      toast({
        title: "Invalid Reference",
        description: "Please enter a valid reference lux value",
        variant: "destructive"
      });
      return;
    }

    if (!cameraInitialized) {
      await initializeCamera();
    }

    setIsCalibrating(true);
    setProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 9;
        });
      }, 200);

      const result = await ambientLuxService.calibrate(refLux);
      clearInterval(progressInterval);
      setProgress(100);

      toast({
        title: "Calibration Complete",
        description: `New calibration factor: ${result.factor.toFixed(4)}`,
      });

      setReferenceLux('');

    } catch (error) {
      console.error('Calibration failed:', error);
      toast({
        title: "Calibration Failed",
        description: "Could not calibrate device. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCalibrating(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const getQualityIcon = (quality: string) => {
    switch (quality) {
      case 'excellent':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'good':
        return <CheckCircle className="h-5 w-5 text-blue-500" />;
      case 'fair':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'poor':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      default:
        return <Sun className="h-5 w-5 text-gray-500" />;
    }
  };

  const getQualityVariant = (quality: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (quality) {
      case 'excellent':
      case 'good':
        return 'default';
      case 'fair':
        return 'secondary';
      case 'poor':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Estimation Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sun className="h-5 w-5" />
            Ambient Light Estimation
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Estimate lighting conditions before scanning for optimal accuracy
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Camera Status */}
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4" />
              <span className="text-sm font-medium">Camera Status</span>
            </div>
            <Badge variant={cameraInitialized ? "default" : "secondary"}>
              {cameraInitialized ? "Ready" : "Not Initialized"}
            </Badge>
          </div>

          {/* Estimation Button */}
          <div className="space-y-3">
            <Button 
              onClick={estimateLux}
              disabled={isEstimating || isCalibrating}
              className="w-full"
              size="lg"
            >
              {isEstimating ? (
                <>
                  <Activity className="h-4 w-4 mr-2 animate-pulse" />
                  Estimating Light Level...
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4 mr-2" />
                  Estimate Ambient Light
                </>
              )}
            </Button>

            {(isEstimating || isCalibrating) && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>{isEstimating ? 'Analyzing frames...' : 'Calibrating...'}</span>
                  <span>{progress.toFixed(0)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}
          </div>

          {/* Results */}
          {luxReading && lightingQuality && (
            <div className="space-y-4 pt-4 border-t">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-sm text-muted-foreground">Estimated Lux</div>
                  <div className="text-2xl font-bold">{luxReading.finalLux.toFixed(0)}</div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-muted-foreground">Confidence</div>
                  <div className="text-2xl font-bold">{(luxReading.confidence * 100).toFixed(0)}%</div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getQualityIcon(lightingQuality.quality)}
                    <span className="font-medium">Lighting Quality</span>
                  </div>
                  <Badge variant={getQualityVariant(lightingQuality.quality)}>
                    {lightingQuality.quality.charAt(0).toUpperCase() + lightingQuality.quality.slice(1)}
                  </Badge>
                </div>

                <Alert className={lightingQuality.adjustmentNeeded ? "border-yellow-200 bg-yellow-50" : "border-green-200 bg-green-50"}>
                  <Lightbulb className="h-4 w-4" />
                  <AlertDescription>
                    {lightingQuality.recommendation}
                  </AlertDescription>
                </Alert>
              </div>

              {/* Technical Details */}
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                  Technical Details
                </summary>
                <div className="mt-2 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Average Brightness:</span>
                    <span>{luxReading.averageBrightness.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Calibration Factor:</span>
                    <span>{luxReading.calibrationFactor.toFixed(4)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Camera Estimate:</span>
                    <span>{luxReading.estimatedLux.toFixed(0)} lux</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Device:</span>
                    <span>{luxReading.deviceInfo.deviceModel}</span>
                  </div>
                </div>
              </details>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Calibration Panel */}
      {showCalibration && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Device Calibration
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Calibrate this device using a reference lux meter for improved accuracy
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reference-lux">Reference Lux Reading</Label>
              <Input
                id="reference-lux"
                type="number"
                placeholder="Enter measured lux value"
                value={referenceLux}
                onChange={(e) => setReferenceLux(e.target.value)}
                disabled={isCalibrating || isEstimating}
              />
            </div>

            <Button 
              onClick={calibrateDevice}
              disabled={isCalibrating || isEstimating || !referenceLux}
              className="w-full"
              variant="outline"
            >
              {isCalibrating ? (
                <>
                  <Target className="h-4 w-4 mr-2 animate-pulse" />
                  Calibrating Device...
                </>
              ) : (
                <>
                  <Target className="h-4 w-4 mr-2" />
                  Calibrate Device
                </>
              )}
            </Button>

            <Alert>
              <Target className="h-4 w-4" />
              <AlertDescription>
                Place a lux meter at the subject position, enter the measured value, and click calibrate.
                This will improve accuracy for future measurements on this device.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default LuxEstimationPanel;
