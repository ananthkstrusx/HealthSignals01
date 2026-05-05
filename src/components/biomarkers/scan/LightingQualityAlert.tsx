import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Sun, AlertTriangle, Info } from 'lucide-react';

interface LightingQualityAlertProps {
  lightingConditions: {
    lux: number;
    quality: string;
    signal_quality: string;
    recommendation: string;
  } | null;
}

export const LightingQualityAlert: React.FC<LightingQualityAlertProps> = ({ lightingConditions }) => {
  if (!lightingConditions) return null;

  const { lux, quality, signal_quality, recommendation } = lightingConditions;

  // Only show alert for suboptimal lighting
  if (quality === 'good' || quality === 'very-good' || quality === 'excellent') {
    return null;
  }

  const getAlertVariant = () => {
    if (quality === 'poor' || quality === 'too-bright') {
      return 'destructive';
    }
    return 'default';
  };

  const getIcon = () => {
    if (quality === 'poor' || quality === 'too-bright') {
      return <AlertTriangle className="h-4 w-4" />;
    }
    return <Info className="h-4 w-4" />;
  };

  return (
    <Alert variant={getAlertVariant()} className="mb-4">
      <div className="flex items-start gap-2">
        {getIcon()}
        <div className="flex-1">
          <AlertTitle className="flex items-center gap-2">
            <Sun className="h-4 w-4" />
            Lighting Conditions: {signal_quality} ({lux} lux)
          </AlertTitle>
          <AlertDescription className="text-sm mt-1">
            {recommendation}
            {(quality === 'poor' || quality === 'low' || quality === 'moderate') && (
              <span className="block mt-1 font-medium">
                Suboptimal lighting may affect biomarker accuracy (especially Hb/HbA1c). Consider retaking scan in better lighting.
              </span>
            )}
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
};
