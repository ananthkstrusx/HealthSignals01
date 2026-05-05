import React, { useEffect } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Phone } from 'lucide-react';
import { getHypertensiveSeverity } from '@/utils/biomarkerRanges';
import { useToast } from '@/hooks/use-toast';

interface HypertensiveCrisisAlertProps {
  systolic: number;
  diastolic: number;
}

export const HypertensiveCrisisAlert: React.FC<HypertensiveCrisisAlertProps> = ({
  systolic,
  diastolic
}) => {
  const { toast } = useToast();
  const hypertensiveStatus = getHypertensiveSeverity(systolic, diastolic);

  // Show urgent toast notification for critical values
  useEffect(() => {
    if (hypertensiveStatus.isCritical) {
      toast({
        variant: 'destructive',
        title: hypertensiveStatus.label,
        description: hypertensiveStatus.action,
        duration: 10000, // 10 seconds for critical alerts
      });
    }
  }, [hypertensiveStatus, toast]);

  // Only render alert for critical cases
  if (!hypertensiveStatus.isCritical) {
    return null;
  }

  const isEmergency = hypertensiveStatus.severity === 'emergency';

  return (
    <Alert 
      variant="destructive" 
      className={`border-2 ${isEmergency ? 'border-red-600 bg-red-50 dark:bg-red-950/30 animate-pulse' : 'border-red-500 bg-red-50 dark:bg-red-950/20'}`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className={`h-6 w-6 ${isEmergency ? 'text-red-700 animate-pulse' : 'text-red-600'}`} />
        <div className="flex-1 space-y-2">
          <AlertTitle className="text-lg font-bold text-red-900 dark:text-red-100">
            {hypertensiveStatus.label}
          </AlertTitle>
          <AlertDescription className="text-red-800 dark:text-red-200 space-y-2">
            <div className="font-semibold text-base">
              Blood Pressure: {systolic}/{diastolic} mmHg
            </div>
            <div className="text-sm">
              {hypertensiveStatus.action}
            </div>
            
            {isEmergency && (
              <div className="mt-3 p-3 bg-red-100 dark:bg-red-900/30 rounded-md border border-red-300 dark:border-red-800">
                <p className="font-bold text-red-900 dark:text-red-100 mb-2">
                  ⚠️ MEDICAL EMERGENCY
                </p>
                <p className="text-sm text-red-800 dark:text-red-200 mb-3">
                  This is a hypertensive emergency. High blood pressure at this level can cause organ damage including stroke, heart attack, or kidney failure.
                </p>
                <Button
                  variant="destructive"
                  className="w-full bg-red-700 hover:bg-red-800 text-white font-bold"
                  onClick={() => window.location.href = 'tel:911'}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  CALL 911 NOW
                </Button>
              </div>
            )}

            {!isEmergency && hypertensiveStatus.severity === 'urgency' && (
              <div className="mt-3 p-3 bg-orange-100 dark:bg-orange-900/30 rounded-md border border-orange-300 dark:border-orange-800">
                <p className="font-bold text-orange-900 dark:text-orange-100 mb-1">
                  ⚠️ URGENT CARE NEEDED
                </p>
                <p className="text-sm text-orange-800 dark:text-orange-200">
                  Visit emergency department or urgent care clinic within 1-2 hours. Do not wait until tomorrow.
                </p>
              </div>
            )}
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
};
