import { FileText } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGImageAnalysis } from '@/components/ai-ecg/ECGComponents';

export function ImageAnalysisPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="ECG Image Analysis"
        subtitle="Upload ECG images or PDFs for AI-powered analysis. Our vision models extract waveform data and provide comprehensive cardiac interpretations."
        icon={FileText}
        gradient="green"
      />
      <ECGImageAnalysis />
    </div>
  );
}
