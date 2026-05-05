import React from 'react';
import { AlertCircle, CheckCircle, Lightbulb } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface SignalQualityData {
  snr: number;
  motion: number;
  light: number;
  overall: 'excellent' | 'good' | 'fair' | 'poor';
}

interface SignalQualityGuideProps {
  signalData?: SignalQualityData;
}

export const SignalQualityGuide: React.FC<SignalQualityGuideProps> = ({ signalData }) => {
  if (!signalData) {
    return (
      <Alert>
        <Lightbulb className="h-4 w-4" />
        <AlertTitle>Signal Quality Guide</AlertTitle>
        <AlertDescription>
          Start a scan to receive real-time recommendations for improving signal quality.
        </AlertDescription>
      </Alert>
    );
  }

  const recommendations: { type: 'error' | 'warning' | 'success'; message: string }[] = [];

  // Analyze SNR
  if (signalData.snr < 20) {
    recommendations.push({
      type: 'error',
      message: '🔴 Critical: Signal-to-noise ratio is too low. Ensure your face is well-lit and camera lens is clean.'
    });
  } else if (signalData.snr < 25) {
    recommendations.push({
      type: 'warning',
      message: '⚠️ Move to better lighting conditions. Natural daylight or bright indoor lighting recommended.'
    });
  }

  // Analyze Motion
  if (signalData.motion > 35) {
    recommendations.push({
      type: 'error',
      message: '🔴 Critical: Too much head movement detected. Keep your head still and rest your device on a stable surface.'
    });
  } else if (signalData.motion > 25) {
    recommendations.push({
      type: 'warning',
      message: '⚠️ Reduce head movement. Try to stay as still as possible during the scan.'
    });
  }

  // Analyze Light Quality
  if (signalData.light < 50) {
    recommendations.push({
      type: 'error',
      message: '🔴 Critical: Insufficient lighting. Move to a brighter area or turn on additional lights.'
    });
  } else if (signalData.light < 60) {
    recommendations.push({
      type: 'warning',
      message: '⚠️ Lighting could be better. Adjust camera angle to avoid shadows on your face.'
    });
  }

  // Overall quality check
  if (signalData.overall === 'excellent' && recommendations.length === 0) {
    recommendations.push({
      type: 'success',
      message: '✅ Excellent signal quality! Continue maintaining current conditions.'
    });
  } else if (signalData.overall === 'good' && recommendations.length === 0) {
    recommendations.push({
      type: 'success',
      message: '✅ Good signal quality. Scan results should be accurate.'
    });
  }

  return (
    <div className="space-y-3">
      {recommendations.length === 0 && signalData.overall === 'fair' && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Fair Signal Quality</AlertTitle>
          <AlertDescription>
            Signal quality is acceptable but could be improved for better accuracy.
          </AlertDescription>
        </Alert>
      )}

      {recommendations.map((rec, index) => (
        <Alert
          key={index}
          variant={rec.type === 'error' ? 'destructive' : rec.type === 'warning' ? 'default' : 'default'}
          className={rec.type === 'success' ? 'border-green-500 bg-green-50 dark:bg-green-950' : ''}
        >
          {rec.type === 'success' ? (
            <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
          ) : rec.type === 'warning' ? (
            <Lightbulb className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <AlertDescription className="ml-2">{rec.message}</AlertDescription>
        </Alert>
      ))}

      <div className="mt-4 p-4 rounded-lg border bg-muted/50">
        <p className="text-sm font-medium mb-2">Quick Tips for Best Results:</p>
        <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
          <li>Use natural daylight or bright indoor lighting</li>
          <li>Keep your face centered in the camera frame</li>
          <li>Minimize head and body movement</li>
          <li>Ensure camera lens is clean and unobstructed</li>
          <li>Avoid backlighting (light source behind you)</li>
        </ul>
      </div>
    </div>
  );
};

export default SignalQualityGuide;
