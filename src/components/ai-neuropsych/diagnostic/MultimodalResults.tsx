import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Smile, Mic, Brain, TrendingUp, AlertCircle } from 'lucide-react';

interface ModalityResult {
  name: string;
  icon: React.ReactNode;
  metrics: Array<{
    label: string;
    value: string | number;
    status?: 'normal' | 'warning' | 'alert';
  }>;
  summary: string;
}

export const MultimodalResults: React.FC = () => {
  const facialResults: ModalityResult = {
    name: 'Facial (VitalFusion)',
    icon: <Smile className="h-5 w-5" />,
    metrics: [
      { label: 'Mood Variance', value: '0.32', status: 'normal' },
      { label: 'Stress Index', value: '68/100', status: 'warning' },
      { label: 'Affective Consistency', value: '85%', status: 'normal' },
      { label: 'HR', value: '72 bpm', status: 'normal' },
      { label: 'HRV', value: '45 ms', status: 'warning' },
    ],
    summary: 'Moderate stress indicators detected with stable emotional consistency. HRV suggests mild autonomic imbalance.'
  };

  const speechResults: ModalityResult = {
    name: 'Speech Analysis',
    icon: <Mic className="h-5 w-5" />,
    metrics: [
      { label: 'Coherence Index', value: '78%', status: 'normal' },
      { label: 'Prosody Variability', value: '0.42', status: 'normal' },
      { label: 'Depression Marker', value: 'Low', status: 'normal' },
      { label: 'Speech Anxiety', value: '35/100', status: 'normal' },
    ],
    summary: 'Speech patterns show normal coherence and prosodic variation. No significant anxiety or depression markers detected.'
  };

  const eegResults: ModalityResult = {
    name: 'EEG Interpretation',
    icon: <Brain className="h-5 w-5" />,
    metrics: [
      { label: 'Cognitive Load', value: '62/100', status: 'warning' },
      { label: 'Relaxation Index', value: '55%', status: 'normal' },
      { label: 'Coherence Score', value: '0.74', status: 'normal' },
      { label: 'Theta/Beta Ratio', value: '1.8', status: 'warning' },
    ],
    summary: 'Elevated cognitive load with slightly increased theta/beta ratio. Coherence patterns within normal range.'
  };

  const results = [facialResults, speechResults, eegResults];

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'alert': return 'text-red-600 dark:text-red-400';
      case 'warning': return 'text-yellow-600 dark:text-yellow-400';
      default: return 'text-green-600 dark:text-green-400';
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg">Multimodal Results Summary</CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          AI-powered analysis from facial, speech, and EEG data
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="facial" className="w-full">
          <TabsList className="grid w-full grid-cols-3 h-auto">
            <TabsTrigger value="facial" className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2 py-2">
              <Smile className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Facial</span>
            </TabsTrigger>
            <TabsTrigger value="speech" className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2 py-2">
              <Mic className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Speech</span>
            </TabsTrigger>
            <TabsTrigger value="eeg" className="text-xs sm:text-sm flex items-center gap-1 sm:gap-2 py-2">
              <Brain className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">EEG</span>
            </TabsTrigger>
          </TabsList>

          {results.map((result, idx) => (
            <TabsContent 
              key={idx} 
              value={['facial', 'speech', 'eeg'][idx]}
              className="space-y-4 mt-4"
            >
              {/* Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.metrics.map((metric, mIdx) => (
                  <div key={mIdx} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <span className="text-xs sm:text-sm text-muted-foreground">{metric.label}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm sm:text-base font-bold ${getStatusColor(metric.status)}`}>
                        {metric.value}
                      </span>
                      {metric.status === 'warning' && <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-500" />}
                      {metric.status === 'alert' && <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 text-red-500" />}
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary */}
              <div className="p-3 sm:p-4 bg-primary/5 rounded-lg border border-primary/10">
                <div className="flex items-start gap-2">
                  <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-muted-foreground">{result.summary}</p>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
};
