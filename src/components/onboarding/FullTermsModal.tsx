import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface FullTermsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const FullTermsModal: React.FC<FullTermsModalProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Full Terms of Use</DialogTitle>
          <DialogDescription>
            Complete terms and conditions for using Forecura
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 text-sm">
            <section>
              <h3 className="font-semibold text-base mb-2">1. Acceptance of Terms</h3>
              <p className="text-muted-foreground leading-relaxed">
                By accessing and using Forecura's AI-based health screening platform, you acknowledge 
                that you have read, understood, and agree to be bound by these Terms of Use and all 
                applicable laws and regulations.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">2. Medical Disclaimer</h3>
              <p className="text-muted-foreground leading-relaxed">
                Forecura provides AI-derived wellness indicators for screening purposes only. These 
                are NOT medical diagnoses. Always consult qualified healthcare professionals for 
                medical advice, diagnosis, or treatment decisions.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">3. Permitted Use</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                You agree to use Forecura solely for:
              </p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>Personal wellness monitoring</li>
                <li>Healthcare provider-approved clinical workflows</li>
                <li>Educational and research purposes with proper authorization</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">4. Prohibited Activities</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                You agree NOT to:
              </p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>Reverse engineer, decompile, or disassemble any part of the platform</li>
                <li>Use the service for unauthorized commercial purposes</li>
                <li>Attempt to circumvent security measures or access restrictions</li>
                <li>Share or sell access credentials to unauthorized parties</li>
                <li>Use AI results as the sole basis for medical decisions without clinical validation</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">5. Accuracy and Limitations</h3>
              <p className="text-muted-foreground leading-relaxed">
                AI biomarker readings may vary based on environmental factors including lighting 
                conditions, camera quality, user positioning, motion artifacts, and physiological 
                variations. Results should be interpreted within the context of comprehensive 
                clinical assessment.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">6. Updates to Terms</h3>
              <p className="text-muted-foreground leading-relaxed">
                Forecura reserves the right to modify these terms at any time. Continued use of 
                the platform after changes constitutes acceptance of the updated terms. Users will 
                be notified of material changes.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">7. Limitation of Liability</h3>
              <p className="text-muted-foreground leading-relaxed">
                Forecura provides the service "as is" without warranties of any kind. We are not 
                liable for decisions made based on AI-generated wellness indicators without proper 
                clinical validation.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">8. Compliance</h3>
              <p className="text-muted-foreground leading-relaxed">
                Users must comply with all applicable local, state, national, and international 
                laws and regulations, including healthcare data protection requirements (HIPAA, 
                DPDP, GDPR, PDPA).
              </p>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
