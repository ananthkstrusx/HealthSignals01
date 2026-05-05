import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Brain, Zap, Waves } from 'lucide-react';

interface EEGFeature {
  name: string;
  value: number;
  unit: string;
  status: 'normal' | 'elevated' | 'reduced';
}

interface EEGFeatureDisplayProps {
  features: {
    spectralPower: {
      alpha: number;
      beta: number;
      delta: number;
      theta: number;
      gamma: number;
    };
    ratios: {
      thetaBeta: number;
    };
    coherence: number;
    cognitiveLoad: number;
    relaxationIndex: number;
  };
}

export const EEGFeatureDisplay: React.FC<EEGFeatureDisplayProps> = ({ features }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'bg-green-500/10 text-green-700 dark:text-green-400';
      case 'elevated': return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400';
      case 'reduced': return 'bg-blue-500/10 text-blue-700 dark:text-blue-400';
      default: return 'bg-gray-500/10 text-gray-700 dark:text-gray-400';
    }
  };

  const spectralFeatures: EEGFeature[] = [
    { name: 'Delta', value: features.spectralPower.delta, unit: 'μV²', status: 'normal' },
    { name: 'Theta', value: features.spectralPower.theta, unit: 'μV²', status: 'normal' },
    { name: 'Alpha', value: features.spectralPower.alpha, unit: 'μV²', status: 'elevated' },
    { name: 'Beta', value: features.spectralPower.beta, unit: 'μV²', status: 'normal' },
    { name: 'Gamma', value: features.spectralPower.gamma, unit: 'μV²', status: 'reduced' },
  ];

  return (
    <div className="space-y-4">
      {/* Spectral Power */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Waves className="h-4 w-4 sm:h-5 sm:w-5" />
            Spectral Power Bands
          </CardTitle>
          <CardDescription className="text-sm">
            Frequency domain analysis (0.5–50 Hz)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {spectralFeatures.map((feature) => (
              <div key={feature.name} className="p-3 rounded-lg border bg-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{feature.name}</span>
                  <Badge className={getStatusColor(feature.status)} variant="secondary">
                    {feature.status}
                  </Badge>
                </div>
                <p className="text-xl sm:text-2xl font-bold">
                  {feature.value.toFixed(2)}
                  <span className="text-sm text-muted-foreground ml-1">{feature.unit}</span>
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Key Indices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Brain className="h-4 w-4" />
              Cognitive Load
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold">{features.cognitiveLoad}</span>
                <span className="text-muted-foreground mb-1">/100</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2">
                <div 
                  className="bg-primary rounded-full h-2 transition-all"
                  style={{ width: `${features.cognitiveLoad}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Derived from frontal theta-beta ratio
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Relaxation Index
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold">{features.relaxationIndex}</span>
                <span className="text-muted-foreground mb-1">/100</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2">
                <div 
                  className="bg-green-500 rounded-full h-2 transition-all"
                  style={{ width: `${features.relaxationIndex}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Alpha power normalization
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Metrics */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Activity className="h-4 w-4 sm:h-5 sm:w-5" />
            Additional Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Theta/Beta Ratio</p>
              <p className="text-xl font-semibold">{features.ratios.thetaBeta.toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">ADHD/Attention marker</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Coherence Score</p>
              <p className="text-xl font-semibold">{features.coherence.toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">Brain synchronization</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
