
import React from 'react';
import { ClinicalInterpretationsPanel } from './ClinicalInterpretationsPanel';
import { ScanResultsDisclaimer } from './ScanResultsDisclaimer';

interface ScanInterpretationsProps {
  scanResults: any;
  referenceRanges: Record<string, any>;
  getBiomarkerInterpretation: (name: string, value: number) => string;
}

export const ScanInterpretations: React.FC<ScanInterpretationsProps> = ({
  scanResults,
  referenceRanges,
  getBiomarkerInterpretation
}) => {
  return (
    <div>
      <ClinicalInterpretationsPanel scanResults={scanResults} />
      <ScanResultsDisclaimer />
    </div>
  );
};
