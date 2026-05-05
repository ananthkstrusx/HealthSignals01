import { Eye } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGImageAnalysisResults } from '@/components/ai-ecg/ECGComponents';

export function ImageResultsPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Image Analysis Results"
        subtitle="Review historical ECG image analysis results. View detailed interpretations, waveform measurements, and AI-generated cardiac assessments."
        icon={Eye}
        gradient="purple"
      />
      <ECGImageAnalysisResults />
    </div>
  );
}
