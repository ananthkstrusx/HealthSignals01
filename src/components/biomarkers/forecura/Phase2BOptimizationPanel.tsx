
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Settings, Cpu, HardDrive, Zap, CheckCircle } from 'lucide-react';
import OptimizationMonitor from './OptimizationMonitor';

interface Phase2BOptimizationPanelProps {
  onSettingsChange: (settings: OptimizationSettings) => void;
}

interface OptimizationSettings {
  enableDynamicSampling: boolean;
  enableEarlyTermination: boolean;
  enableParallelProcessing: boolean;
  enableMemoryOptimization: boolean;
  qualityThreshold: number;
  performanceMode: 'balanced' | 'quality' | 'speed';
}

const Phase2BOptimizationPanel: React.FC<Phase2BOptimizationPanelProps> = ({ onSettingsChange }) => {
  const [settings, setSettings] = useState<OptimizationSettings>({
    enableDynamicSampling: true,
    enableEarlyTermination: true,
    enableParallelProcessing: true,
    enableMemoryOptimization: true,
    qualityThreshold: 85,
    performanceMode: 'balanced'
  });

  // Mock performance metrics for demonstration
  const [performanceMetrics] = useState({
    cpuUsage: 45.2,
    memoryUsage: 32.8,
    processingSpeed: 28.5,
    signalQuality: 92.3
  });

  const updateSetting = <K extends keyof OptimizationSettings>(
    key: K,
    value: OptimizationSettings[K]
  ) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    onSettingsChange(newSettings);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Phase 2B Optimization Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Performance Mode Selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Performance Mode</label>
            <div className="flex gap-2">
              {(['balanced', 'quality', 'speed'] as const).map((mode) => (
                <Button
                  key={mode}
                  variant={settings.performanceMode === mode ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSetting('performanceMode', mode)}
                  className="capitalize"
                >
                  {mode}
                </Button>
              ))}
            </div>
          </div>

          {/* Optimization Toggles */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="text-sm font-medium">Dynamic Sampling</label>
                <p className="text-xs text-muted-foreground">
                  Adjust sampling rate based on signal quality
                </p>
              </div>
              <Switch
                checked={settings.enableDynamicSampling}
                onCheckedChange={(checked) => updateSetting('enableDynamicSampling', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="text-sm font-medium">Early Termination</label>
                <p className="text-xs text-muted-foreground">
                  Stop processing when confidence threshold is reached
                </p>
              </div>
              <Switch
                checked={settings.enableEarlyTermination}
                onCheckedChange={(checked) => updateSetting('enableEarlyTermination', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="text-sm font-medium">Parallel Processing</label>
                <p className="text-xs text-muted-foreground">
                  Process multiple channels simultaneously
                </p>
              </div>
              <Switch
                checked={settings.enableParallelProcessing}
                onCheckedChange={(checked) => updateSetting('enableParallelProcessing', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="text-sm font-medium">Memory Optimization</label>
                <p className="text-xs text-muted-foreground">
                  Use memory-efficient algorithms
                </p>
              </div>
              <Switch
                checked={settings.enableMemoryOptimization}
                onCheckedChange={(checked) => updateSetting('enableMemoryOptimization', checked)}
              />
            </div>
          </div>

          {/* Quality Threshold Slider */}
          <div className="space-y-3">
            <label className="text-sm font-medium">
              Quality Threshold: {settings.qualityThreshold}%
            </label>
            <Slider
              value={[settings.qualityThreshold]}
              onValueChange={(value) => updateSetting('qualityThreshold', value[0])}
              max={100}
              min={50}
              step={5}
              className="w-full"
            />
          </div>

          {/* Status Indicators */}
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="flex items-center gap-1">
              <CheckCircle className="w-3 h-3" />
              Edge Computing Ready
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-1">
              <Cpu className="w-3 h-3" />
              Multi-threaded
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-1">
              <HardDrive className="w-3 h-3" />
              Memory Optimized
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Performance Monitor */}
      <OptimizationMonitor metrics={performanceMetrics} />
    </div>
  );
};

export default Phase2BOptimizationPanel;
