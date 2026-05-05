import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText } from 'lucide-react';
import { FullTermsModal } from './FullTermsModal';

interface TermsScreenProps {
  onAccept: () => void;
}

export const TermsScreen: React.FC<TermsScreenProps> = ({ onAccept }) => {
  const [showFullTerms, setShowFullTerms] = useState(false);

  return (
    <>
      <ScrollArea className="h-[400px] pr-4">
        <div className="space-y-6 text-sm leading-relaxed">
          <p className="text-foreground/90">
            Forecura provides AI-based health screening indicators to support wellness monitoring. 
            These insights are not medical diagnoses and should not be used as the sole basis for 
            clinical decisions.
          </p>

          <div className="space-y-3">
            <p className="font-semibold text-foreground">By continuing, you agree to:</p>
            <ul className="space-y-2 pl-6">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>Use Forecura only for personal wellness or approved clinical workflows.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>Understand that results may vary due to lighting, device quality, posture, or motion.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>Not misuse, modify, or reverse-engineer the platform.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span>Accept that Forecura may update these terms periodically.</span>
              </li>
            </ul>
          </div>
        </div>
      </ScrollArea>

      <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t">
        <Button
          variant="outline"
          className="w-full sm:w-auto"
          onClick={() => setShowFullTerms(true)}
        >
          <FileText className="w-4 h-4 mr-2" />
          View Full Terms of Use
        </Button>
        <Button
          className="w-full sm:flex-1"
          onClick={onAccept}
        >
          I Agree
        </Button>
      </div>

      <FullTermsModal 
        open={showFullTerms} 
        onOpenChange={setShowFullTerms} 
      />
    </>
  );
};
