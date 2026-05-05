import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertCircle } from 'lucide-react';

interface MedicalDisclaimerScreenProps {
  onAccept: () => void;
  isLoading?: boolean;
}

export const MedicalDisclaimerScreen: React.FC<MedicalDisclaimerScreenProps> = ({ 
  onAccept, 
  isLoading = false 
}) => {
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <>
      <ScrollArea className="h-[400px] pr-4">
        <div className="space-y-6 text-sm leading-relaxed">
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-foreground/90">
              Forecura's AI provides screening indicators only, not a clinical diagnosis. 
              Always consult a physician for medical guidance.
            </p>
          </div>

          <div className="space-y-3">
            <p className="font-semibold text-foreground">Please note:</p>
            <ul className="space-y-2 pl-6">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>
                  AI biomarker values (e.g., Hb, HbA1c, Cholesterol, SpectraSense vitals, cognitive scores) 
                  are estimates, not lab results.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>
                  Accuracy may vary depending on lighting, camera quality, stability, and user posture.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>
                  Do not adjust medications, treatments, or lifestyle decisions based solely on AI readings.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>
                  Clinicians must apply independent clinical judgment and follow regulatory guidelines.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </ScrollArea>

      <div className="space-y-4 pt-6 border-t">
        <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
          <Checkbox
            id="medical-disclaimer"
            checked={acknowledged}
            onCheckedChange={(checked) => setAcknowledged(checked as boolean)}
            className="mt-0.5"
          />
          <label
            htmlFor="medical-disclaimer"
            className="text-sm font-medium leading-relaxed cursor-pointer"
          >
            I acknowledge that Forecura is a screening tool and not a diagnostic device.
          </label>
        </div>

        <Button
          className="w-full"
          onClick={onAccept}
          disabled={!acknowledged || isLoading}
        >
          {isLoading ? 'Saving...' : 'I Understand & Accept'}
        </Button>
      </div>
    </>
  );
};
