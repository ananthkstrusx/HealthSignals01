import { Activity } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGRealTimeAnalysis } from '@/components/ai-ecg/ECGComponents';

export function RealTimeAnalysisPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Real-time ECG Analysis"
        subtitle="Capture and analyze ECG signals in real-time using advanced AI algorithms. Get instant cardiac health insights with rhythm classification and anomaly detection."
        icon={Activity}
        gradient="blue"
      />
      <ECGRealTimeAnalysis />
    </div>
  );
}
