import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Waves, AlertTriangle, Eye, Droplets, Thermometer } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export const SilentHeartStressSignature: React.FC = () => {
  const shssData = {
    current: 0.34,
    status: 'mild',
    confidence: 0.87,
    trend: '+0.08',
    signals: {
      microSweat: { value: 0.28, status: 'normal', label: 'Micro-Sweat Reflectance' },
      facialThermal: { value: 0.42, status: 'mild', label: 'Facial Thermal Pattern' },
      rppgOscillation: { value: 0.31, status: 'normal', label: 'SpectraSense Micro-Oscillations' },
      autonomicLoad: { value: 0.35, status: 'mild', label: 'Autonomic Load Index' }
    },
    timeline: [
      { time: '06:00', value: 0.18, label: 'Morning' },
      { time: '09:00', value: 0.25, label: 'Mid-morning' },
      { time: '12:00', value: 0.38, label: 'Midday' },
      { time: '15:00', value: 0.42, label: 'Afternoon' },
      { time: '18:00', value: 0.29, label: 'Evening' },
      { time: '21:00', value: 0.22, label: 'Night' }
    ]
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'mild':
        return 'text-amber-600 dark:text-amber-400';
      case 'moderate':
        return 'text-orange-600 dark:text-orange-400';
      case 'elevated':
        return 'text-rose-600 dark:text-rose-400';
      default:
        return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      normal: 'secondary',
      mild: 'outline',
      moderate: 'default',
      elevated: 'destructive'
    };
    return variants[status] || 'secondary';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-united-navy/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Waves className="h-5 w-5 text-united-navy dark:text-united-gold" />
            Silent Heart Stress Signature (SHSS™)
          </CardTitle>
          <CardDescription>
            Detects subtle autonomic patterns invisible to conventional monitoring — 
            your heart's hidden strain signals
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Current Status Alert */}
      {shssData.status !== 'normal' && (
        <Alert className="border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20">
          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertDescription className="text-sm">
            <strong>Minor Silent Stress Detected:</strong> Your AI detected mild autonomic load 
            increase without external stressors. Consider reviewing sleep quality and lifestyle habits.
          </AlertDescription>
        </Alert>
      )}

      {/* Current SHSS Level */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Current Silent Stress Level</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className={`text-5xl font-bold ${getStatusColor(shssData.status)}`}>
                {shssData.current.toFixed(2)}
              </p>
              <p className="text-sm text-muted-foreground">
                Confidence: {(shssData.confidence * 100).toFixed(0)}%
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge variant={getStatusBadge(shssData.status)}>
                {shssData.status.toUpperCase()}
              </Badge>
              <Badge variant="outline" className="gap-1">
                {shssData.trend > '0' ? '+' : ''}{shssData.trend} today
              </Badge>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Hidden Stress Level</p>
            <Progress value={shssData.current * 100} className="h-3" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>None (0.0)</span>
              <span>Mild (0.3)</span>
              <span>Moderate (0.6)</span>
              <span>High (1.0)</span>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
            <p className="text-sm">
              <Eye className="inline h-4 w-4 mr-1 text-united-navy dark:text-united-gold" />
              <strong>What This Means:</strong> Your cardiovascular system shows subtle signs of 
              compensatory stress that wouldn't appear on standard monitoring. This early detection 
              allows proactive lifestyle adjustments before biomarker changes occur.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Signal Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Multi-Modal Silent Stress Signals</CardTitle>
          <CardDescription>
            Non-contact biomarkers revealing hidden autonomic activation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {Object.entries(shssData.signals).map(([key, signal]) => {
            const icon = key === 'microSweat' ? Droplets :
                        key === 'facialThermal' ? Thermometer :
                        key === 'rppgOscillation' ? Waves : AlertTriangle;
            const Icon = icon;

            return (
              <div key={key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <p className="text-sm font-medium">{signal.label}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getStatusBadge(signal.status)}>
                      {signal.status}
                    </Badge>
                    <span className="text-sm font-semibold">
                      {signal.value.toFixed(2)}
                    </span>
                  </div>
                </div>
                <Progress value={signal.value * 100} className="h-2" />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* 24-Hour Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Today's Silent Stress Pattern</CardTitle>
          <CardDescription>
            How your hidden stress evolved throughout the day
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {shssData.timeline.map((point, index) => (
              <div key={index} className="flex items-center gap-4">
                <div className="w-16 text-xs text-muted-foreground font-medium">
                  {point.time}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{point.label}</span>
                    <span className="text-xs font-semibold">{point.value.toFixed(2)}</span>
                  </div>
                  <Progress value={point.value * 100} className="h-2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Clinical Significance */}
      <Card className="border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20">
        <CardHeader>
          <CardTitle className="text-lg">Clinical Significance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-600/10 dark:bg-blue-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">1</span>
              </div>
              <p className="text-sm">
                <strong>Early Warning System:</strong> Detects cardiovascular strain before 
                conventional biomarkers (BP, ECG) show abnormalities.
              </p>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-600/10 dark:bg-blue-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">2</span>
              </div>
              <p className="text-sm">
                <strong>Subclinical Detection:</strong> Identifies silent compensatory mechanisms 
                that may precede clinical events by weeks or months.
              </p>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-600/10 dark:bg-blue-400/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">3</span>
              </div>
              <p className="text-sm">
                <strong>Non-Invasive Monitoring:</strong> Uses facial video analysis and SpectraSense — 
                no wearables or blood draws required for continuous tracking.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
