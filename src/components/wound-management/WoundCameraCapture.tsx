import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, RotateCcw, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { CaptureQualityCheck } from '@/types/wound-management';

interface WoundCameraCaptureProps {
  onCapture: (imageData: string, metadata: any) => void;
  onCancel: () => void;
}

// Deterministic quality check based on image analysis
const performImageQualityCheck = async (
  canvas: HTMLCanvasElement,
  imageData: string
): Promise<CaptureQualityCheck> => {
  const context = canvas.getContext('2d');
  if (!context) {
    return {
      isBlurry: false,
      hasGlare: false,
      hasShadows: false,
      isLowLight: false,
      hasScaleMarker: false,
      overallQuality: 'acceptable',
      issues: ['Could not analyze image'],
    };
  }

  const width = canvas.width;
  const height = canvas.height;
  const imageDataObj = context.getImageData(0, 0, width, height);
  const data = imageDataObj.data;

  // Calculate average brightness
  let totalBrightness = 0;
  let brightnessVariance = 0;
  const pixelCount = width * height;
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const brightness = (r + g + b) / 3;
    totalBrightness += brightness;
  }
  
  const avgBrightness = totalBrightness / pixelCount;

  // Calculate brightness variance for contrast/blur detection
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const brightness = (r + g + b) / 3;
    brightnessVariance += Math.pow(brightness - avgBrightness, 2);
  }
  
  const stdDev = Math.sqrt(brightnessVariance / pixelCount);

  // Detect overexposed pixels (glare)
  let overexposedPixels = 0;
  let underexposedPixels = 0;
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r > 250 && g > 250 && b > 250) overexposedPixels++;
    if (r < 10 && g < 10 && b < 10) underexposedPixels++;
  }

  const overexposedRatio = overexposedPixels / pixelCount;
  const underexposedRatio = underexposedPixels / pixelCount;

  // Quality checks based on deterministic image analysis
  const isLowLight = avgBrightness < 60;
  const hasGlare = overexposedRatio > 0.05; // More than 5% overexposed
  const hasShadows = underexposedRatio > 0.15; // More than 15% dark shadows
  const isBlurry = stdDev < 30; // Low contrast/variance indicates blur

  // Scale marker detection: look for regular patterns or high contrast edges
  // This is a simplified check - in production use ML model
  const hasScaleMarker = stdDev > 40 && !isBlurry;

  const issues: string[] = [];
  if (isBlurry) issues.push('Image appears blurry - hold camera steady');
  if (hasGlare) issues.push('Glare detected - adjust lighting angle');
  if (hasShadows) issues.push('Shadows present - improve lighting');
  if (isLowLight) issues.push('Low light conditions - move to brighter area');
  if (!hasScaleMarker) issues.push('Scale marker not detected - include ruler');

  let overallQuality: 'good' | 'poor' | 'acceptable' = 'good';
  if (issues.length >= 3 || isBlurry) {
    overallQuality = 'poor';
  } else if (issues.length >= 1) {
    overallQuality = 'acceptable';
  }

  return {
    isBlurry,
    hasGlare,
    hasShadows,
    isLowLight,
    hasScaleMarker,
    overallQuality,
    issues,
  };
};

export const WoundCameraCapture: React.FC<WoundCameraCaptureProps> = ({
  onCapture,
  onCancel,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [qualityCheck, setQualityCheck] = useState<CaptureQualityCheck | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStream(mediaStream);
    } catch (error) {
      toast({
        title: 'Camera Error',
        description: 'Unable to access camera. Please check permissions.',
        variant: 'destructive',
      });
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const capturePhoto = async () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      if (context) {
        context.drawImage(video, 0, 0);
        const imageData = canvas.toDataURL('image/jpeg', 0.95);
        
        setIsChecking(true);
        
        // Perform deterministic quality check
        const qc = await performImageQualityCheck(canvas, imageData);
        setQualityCheck(qc);
        setCapturedImage(imageData);
        setIsChecking(false);
      }
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setQualityCheck(null);
  };

  const handleUseImage = () => {
    if (capturedImage && qualityCheck) {
      const metadata = {
        timestamp: new Date().toISOString(),
        device: navigator.userAgent,
        qualityCheck: qualityCheck,
        resolution: {
          width: canvasRef.current?.width || 0,
          height: canvasRef.current?.height || 0,
        },
      };
      onCapture(capturedImage, metadata);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Camera View */}
      {!capturedImage && (
        <div className="relative w-full h-full">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
          
          {/* Guidance Overlay */}
          <div className="absolute inset-0 pointer-events-none">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <circle
                cx="50"
                cy="50"
                r="25"
                fill="none"
                stroke="white"
                strokeWidth="0.5"
                strokeDasharray="2 1"
                opacity="0.8"
              />
            </svg>
          </div>

          {/* Instructions */}
          <div className="absolute top-4 left-4 right-4">
            <Alert className="bg-black/60 border-white/20 text-white">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Hold device 30-40cm away. Place measurement marker inside the circle.
              </AlertDescription>
            </Alert>
          </div>

          {/* Controls */}
          <div className="absolute bottom-8 left-0 right-0 flex justify-center items-center gap-4 px-4">
            <Button
              size="icon"
              variant="outline"
              onClick={onCancel}
              className="h-14 w-14 rounded-full border-2 border-white bg-black/40"
            >
              <X className="h-6 w-6 text-white" />
            </Button>
            
            <Button
              size="icon"
              onClick={capturePhoto}
              className="h-20 w-20 rounded-full bg-white hover:bg-white/90"
              disabled={isChecking}
            >
              <Camera className="h-8 w-8 text-black" />
            </Button>
            
            <div className="w-14" /> {/* Spacer for centering */}
          </div>
        </div>
      )}

      {/* Preview & Quality Check */}
      {capturedImage && (
        <div className="relative w-full h-full flex flex-col">
          <div className="flex-1 flex items-center justify-center bg-black p-4">
            <img
              src={capturedImage}
              alt="Captured wound"
              className="max-w-full max-h-full object-contain"
            />
          </div>

          {/* Quality Check Results */}
          <div className="p-4 bg-background space-y-3">
            {qualityCheck && (
              <Card className={
                qualityCheck.overallQuality === 'good' ? 'border-green-500 dark:border-green-400' :
                qualityCheck.overallQuality === 'poor' ? 'border-red-500 dark:border-red-400' :
                'border-amber-500 dark:border-amber-400'
              }>
                <CardContent className="pt-4">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 ${
                      qualityCheck.overallQuality === 'good' ? 'text-green-500 dark:text-green-400' :
                      qualityCheck.overallQuality === 'poor' ? 'text-red-500 dark:text-red-400' :
                      'text-amber-500 dark:text-amber-400'
                    }`}>
                      <AlertCircle className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm mb-1">
                        Quality: {qualityCheck.overallQuality.toUpperCase()}
                      </p>
                      {qualityCheck.issues.length > 0 && (
                        <ul className="text-xs space-y-1">
                          {qualityCheck.issues.map((issue, i) => (
                            <li key={i} className="text-muted-foreground">• {issue}</li>
                          ))}
                        </ul>
                      )}
                      {qualityCheck.overallQuality === 'poor' && (
                        <p className="text-xs text-red-500 dark:text-red-400 mt-2">
                          Consider retaking for better analysis accuracy.
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={handleRetake}
                className="gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Retake
              </Button>
              <Button
                onClick={handleUseImage}
                className="gap-2"
              >
                <Check className="h-4 w-4" />
                Use Image
              </Button>
            </div>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
