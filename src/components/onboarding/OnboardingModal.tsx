import React from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { OnboardingFlow } from './OnboardingFlow';

interface OnboardingModalProps {
  open: boolean;
  onComplete: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ open, onComplete }) => {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="max-w-2xl p-0 gap-0 [&>button]:hidden" 
        onInteractOutside={(e) => e.preventDefault()}
      >
        <OnboardingFlow onComplete={onComplete} />
      </DialogContent>
    </Dialog>
  );
};
