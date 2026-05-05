import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Shield } from 'lucide-react';
import { FullPrivacyPolicyModal } from './FullPrivacyPolicyModal';

interface PrivacyScreenProps {
  onConsent: () => void;
}

export const PrivacyScreen: React.FC<PrivacyScreenProps> = ({ onConsent }) => {
  const [showFullPolicy, setShowFullPolicy] = useState(false);

  return (
    <>
      <ScrollArea className="h-[400px] pr-4">
        <div className="space-y-6 text-sm leading-relaxed">
          <p className="text-foreground/90">
            Forecura captures and processes facial video frames, demographic inputs, and device 
            signals to generate AI-derived wellness indicators. We follow applicable regulations 
            (DPDP, HIPAA where applicable, GDPR principles, and regional health laws).
          </p>

          <div className="space-y-3">
            <p className="font-semibold text-foreground">You consent to:</p>
            <ul className="space-y-2 pl-6">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>Processing of your video frames for real-time analysis.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>Secure storage of derived biomarker data.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>Optional use of anonymized data for research, model improvement, and regulatory filings.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>Exercising your rights: request deletion, correction, export, or withdrawal of consent at any time.</span>
              </li>
            </ul>
          </div>

          <p className="text-sm text-muted-foreground italic border-l-2 border-primary pl-4">
            We do not store raw videos unless you explicitly permit it.
          </p>
        </div>
      </ScrollArea>

      <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t">
        <Button
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => setShowFullPolicy(true)}
        >
          <Shield className="w-4 h-4 mr-2" />
          View Privacy Policy
        </Button>
        <Button
          className="w-full sm:flex-1"
          onClick={onConsent}
        >
          I Consent
        </Button>
      </div>

      <FullPrivacyPolicyModal 
        open={showFullPolicy} 
        onOpenChange={setShowFullPolicy} 
      />
    </>
  );
};
