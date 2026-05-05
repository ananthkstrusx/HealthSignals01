import React from 'react';
import { Activity, Move, Sun, Signal, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface SignalQualityData {
  snr: number;
  motion: number;
  light: number;
  overall: 'excellent' | 'good' | 'fair' | 'poor';
}

interface RealTimeSignalQualityProps {
  signalData?: SignalQualityData;
}

// Placeholder component for metric preview
const MetricPlaceholder: React.FC<{ icon: React.ElementType; label: string; description: string }> = ({ 
  icon: Icon, 
  label, 
  description 
}) => (
  <div className="p-4 rounded-lg border border-united-blue-light bg-muted/30">
    <div className="flex items-center gap-2 mb-2">
      <Icon className="h-5 w-5 text-muted-foreground" />
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
    </div>
    <p className="text-3xl font-bold text-muted-foreground/50">--</p>
    <p className="text-xs text-muted-foreground mt-1">{description}</p>
  </div>
);

export const RealTimeSignalQuality: React.FC<RealTimeSignalQualityProps> = ({ signalData }) => {
  if (!signalData) {
    return (
      <div className="space-y-6">
        {/* Pre-scan status */}
        <div className="flex items-center justify-between p-4 rounded-lg border border-united-blue-light bg-united-blue-muted/20">
          <div className="flex items-center gap-3">
            <Signal className="h-6 w-6 text-united-navy animate-pulse" />
            <div>
              <p className="font-medium text-united-navy">Awaiting Scan</p>
              <p className="text-sm text-muted-foreground">
                Start a SpectraSense scan to see real-time signal metrics
              </p>
            </div>
          </div>
          <Badge variant="outline" className="border-united-gold text-united-navy">
            Not Active
          </Badge>
        </div>
        
        {/* Expected metrics preview (grayed out) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <MetricPlaceholder icon={Activity} label="SNR" description="Signal-to-Noise Ratio (dB)" />
          <MetricPlaceholder icon={Move} label="Motion" description="Movement detection index" />
          <MetricPlaceholder icon={Sun} label="Light" description="Lighting quality index" />
        </div>
        
        {/* Pre-scan checklist */}
        <div className="p-4 rounded-lg border border-united-blue-light bg-muted/30">
          <p className="text-sm font-medium mb-3 text-united-navy">Pre-Scan Checklist:</p>
          <ul className="text-sm text-muted-foreground space-y-2 list-none">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-united-gold" /> Good lighting conditions
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-united-gold" /> Face centered in camera
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-united-gold" /> Stable device position
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-united-gold" /> Clean camera lens
            </li>
          </ul>
        </div>
      </div>
    );
  }

  const getQualityColor = (overall: string) => {
    switch (overall) {
      case 'excellent': return 'text-green-600 dark:text-green-400';
      case 'good': return 'text-united-blue dark:text-united-blue-light';
      case 'fair': return 'text-united-gold dark:text-united-gold';
      case 'poor': return 'text-red-600 dark:text-red-400';
      default: return 'text-muted-foreground';
    }
  };

  // Get badge class with background for better visibility
  const getQualityBadgeClass = (overall: string) => {
    switch (overall) {
      case 'excellent': return 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/50 dark:text-green-200 dark:border-green-700';
      case 'good': return 'bg-united-blue-muted text-united-navy border-united-blue-light dark:bg-united-blue/20 dark:text-united-blue-light dark:border-united-blue';
      case 'fair': return 'bg-united-gold/20 text-united-navy border-united-gold dark:bg-united-gold/20 dark:text-united-gold dark:border-united-gold';
      case 'poor': return 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/50 dark:text-red-200 dark:border-red-700';
      default: return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Overall Quality */}
      <div className="flex items-center justify-between p-4 rounded-lg border border-united-blue-light bg-card">
        <div className="flex items-center gap-3">
          <Signal className={`h-6 w-6 ${getQualityColor(signalData.overall)}`} />
          <div>
            <p className="text-sm font-medium text-muted-foreground">Overall Quality</p>
            <p className={`text-2xl font-bold ${getQualityColor(signalData.overall)} capitalize`}>
              {signalData.overall}
            </p>
          </div>
        </div>
        <span className={`text-sm px-3 py-1 rounded-md border font-medium ${getQualityBadgeClass(signalData.overall)}`}>
          {signalData.overall.toUpperCase()}
        </span>
      </div>

      {/* Individual Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* SNR */}
        <div className="p-4 rounded-lg border border-united-blue-light bg-card">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="h-5 w-5 text-united-gold" />
            <p className="text-sm font-medium text-united-navy">SNR (Signal-to-Noise)</p>
          </div>
          <p className="text-3xl font-bold text-foreground">{signalData.snr.toFixed(1)}</p>
          <p className="text-xs text-muted-foreground mt-1">dB</p>
          <div className="mt-2 text-xs text-muted-foreground">
            {signalData.snr > 30 ? '✓ Excellent' : signalData.snr > 25 ? '✓ Good' : signalData.snr > 20 ? '⚠ Fair' : '✗ Poor'}
          </div>
        </div>

        {/* Motion */}
        <div className="p-4 rounded-lg border border-united-blue-light bg-card">
          <div className="flex items-center gap-2 mb-2">
            <Move className="h-5 w-5 text-united-gold" />
            <p className="text-sm font-medium text-united-navy">Motion Level</p>
          </div>
          <p className="text-3xl font-bold text-foreground">{signalData.motion}</p>
          <p className="text-xs text-muted-foreground mt-1">Index (lower is better)</p>
          <div className="mt-2 text-xs text-muted-foreground">
            {signalData.motion < 15 ? '✓ Excellent' : signalData.motion < 25 ? '✓ Good' : signalData.motion < 35 ? '⚠ Fair' : '✗ Poor'}
          </div>
        </div>

        {/* Light Quality */}
        <div className="p-4 rounded-lg border border-united-blue-light bg-card">
          <div className="flex items-center gap-2 mb-2">
            <Sun className="h-5 w-5 text-united-gold" />
            <p className="text-sm font-medium text-united-navy">Light Quality</p>
          </div>
          <p className="text-3xl font-bold text-foreground">{signalData.light}</p>
          <p className="text-xs text-muted-foreground mt-1">Index</p>
          <div className="mt-2 text-xs text-muted-foreground">
            {signalData.light > 70 ? '✓ Excellent' : signalData.light > 60 ? '✓ Good' : signalData.light > 50 ? '⚠ Fair' : '✗ Poor'}
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div className="p-4 rounded-lg border border-united-blue-light bg-united-blue-muted/20">
        <p className="text-sm text-muted-foreground">
          <strong className="text-united-navy">Signal Quality Metrics:</strong> These real-time metrics indicate the quality of the VitalFusion scan. 
          Higher SNR and light quality with lower motion levels result in more accurate biomarker readings.
        </p>
      </div>
    </div>
  );
};

export default RealTimeSignalQuality;
