import { TrendingUp } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { ECGLiveFeed } from '@/components/ai-ecg/ECGComponents';

export function LiveFeedPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Live ECG Feed"
        subtitle="Stream continuous ECG data from connected devices. Monitor heart rhythm patterns in real-time with instant anomaly alerts."
        icon={TrendingUp}
        gradient="cyan"
      />
      <ECGLiveFeed />
    </div>
  );
}
