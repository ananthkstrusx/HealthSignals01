import React from 'react';
import { AlertCircle } from 'lucide-react';

export const ScanResultsDisclaimer: React.FC = () => {
  return (
    <div className="mt-4 pt-3 border-t border-border/50">
      <p className="text-xs text-muted-foreground/70 text-center flex items-center justify-center gap-1.5">
        <AlertCircle className="h-3 w-3 flex-shrink-0" />
        <span>This is an AI-based estimate. Consult your physician for clinical guidance.</span>
      </p>
    </div>
  );
};
