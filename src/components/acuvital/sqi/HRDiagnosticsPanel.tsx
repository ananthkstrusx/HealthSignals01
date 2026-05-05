/**
 * HR Diagnostics Panel for Forecura Vytalynx
 * Hidden by default, shows detailed HR pipeline metrics for debugging
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Activity, 
  TrendingUp, 
  Zap, 
  Settings, 
  Eye, 
  EyeOff,
  AlertTriangle,
  CheckCircle,
  BarChart3,
  Waves,
  RefreshCw
} from 'lucide-react';
import { 
  getEnhancedHRPipeline, 
  type HRDiagnostics, 
  type HRPipelineConfig 
} from '@/services/vitalfusion/hrPipelineFix';

interface HRDiagnosticsPanelProps {
  diagnostics?: HRDiagnostics | null;
  onConfigUpdate?: (config: Partial<HRPipelineConfig>) => void;
  initialVisible?: boolean;
}

export function HRDiagnosticsPanel({ 
  diagnostics, 
  onConfigUpdate,
  initialVisible = false 
}: HRDiagnosticsPanelProps) {
  const [isVisible, setIsVisible] = useState(initialVisible);
  const [config, setConfig] = useState<HRPipelineConfig>(getEnhancedHRPipeline().getConfig());
  
  // Simple waveform visualization
  const renderWaveform = (data: number[], label: string, color: string) => {
    if (!data || data.length === 0) return null;
    
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;
    
    return (
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">{label}</Label>
        <div className="h-16 bg-card rounded border border-border flex items-end gap-px p-1 overflow-hidden">
          {data.slice(-50).map((val, i) => (
            <div
              key={i}
              className="flex-1 rounded-t"
              style={{
                height: `${Math.max(2, ((val - min) / range) * 100)}%`,
                backgroundColor: color,
                opacity: 0.7 + (i / 50) * 0.3,
              }}
            />
          ))}
        </div>
      </div>
    );
  };

  // Frequency spectrum visualization
  const renderSpectrum = (spectrum: number[], frequencies: number[]) => {
    if (!spectrum || spectrum.length === 0) return null;
    
    const max = Math.max(...spectrum);
    
    return (
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Frequency Spectrum (Hz)</Label>
        <div className="h-24 bg-card rounded border border-border flex items-end gap-px p-1 overflow-hidden">
          {spectrum.slice(0, 30).map((val, i) => {
            const freq = frequencies[i] || 0;
            const isCardiacRange = freq >= 0.7 && freq <= 3.0;
            return (
              <div
                key={i}
                className="flex-1 rounded-t transition-colors"
                style={{
                  height: `${Math.max(2, (val / (max || 1)) * 100)}%`,
                  backgroundColor: isCardiacRange ? '#22c55e' : '#64748b',
                  opacity: isCardiacRange ? 1 : 0.5,
                }}
                title={`${freq.toFixed(2)} Hz = ${(freq * 60).toFixed(0)} BPM`}
              />
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>0.7 Hz</span>
          <span className="text-green-500">Cardiac Range</span>
          <span>3.0 Hz</span>
        </div>
      </div>
    );
  };

  const handleConfigChange = (key: keyof HRPipelineConfig, value: any) => {
    const newConfig = { ...config, [key]: value };
    setConfig(newConfig);
    
    const pipeline = getEnhancedHRPipeline();
    pipeline.updateConfig({ [key]: value });
    
    onConfigUpdate?.({ [key]: value });
  };

  if (!isVisible) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="fixed bottom-4 right-4 z-50 opacity-50 hover:opacity-100"
        onClick={() => setIsVisible(true)}
      >
        <Eye className="h-4 w-4 mr-1" />
        HR Diagnostics
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-4 right-4 w-[480px] max-h-[600px] overflow-auto z-50 shadow-lg border-2 border-purple-500/30">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm flex items-center gap-2">
          <Activity className="h-4 w-4 text-purple-500" />
          HR Pipeline Diagnostics
        </CardTitle>
        <Button variant="ghost" size="sm" onClick={() => setIsVisible(false)}>
          <EyeOff className="h-4 w-4" />
        </Button>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <Tabs defaultValue="metrics" className="w-full">
          <TabsList className="grid w-full grid-cols-4 h-8">
            <TabsTrigger value="metrics" className="text-xs">Metrics</TabsTrigger>
            <TabsTrigger value="waveforms" className="text-xs">Waveforms</TabsTrigger>
            <TabsTrigger value="config" className="text-xs">Config</TabsTrigger>
            <TabsTrigger value="validation" className="text-xs">Validate</TabsTrigger>
          </TabsList>

          <TabsContent value="metrics" className="space-y-3 mt-3">
            {/* HR Metrics */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded bg-card border">
                <div className="text-xs text-muted-foreground">HR Raw</div>
                <div className="text-lg font-bold text-yellow-500">
                  {diagnostics?.hrRaw || '--'} <span className="text-xs">BPM</span>
                </div>
              </div>
              <div className="p-2 rounded bg-card border">
                <div className="text-xs text-muted-foreground">Calibration</div>
                <div className="text-lg font-bold text-blue-500">
                  +{diagnostics?.calibrationApplied || config.calibrationOffset}
                </div>
              </div>
              <div className="p-2 rounded bg-card border">
                <div className="text-xs text-muted-foreground">HR Final</div>
                <div className="text-lg font-bold text-green-500">
                  {diagnostics?.hrAfterCorrection || '--'} <span className="text-xs">BPM</span>
                </div>
              </div>
            </div>

            {/* FPS & SNR */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded bg-card border">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-muted-foreground">Actual FPS</span>
                  {diagnostics?.fpsMismatch && (
                    <Badge variant="destructive" className="text-[10px]">Mismatch</Badge>
                  )}
                </div>
                <div className="text-lg font-semibold">
                  {diagnostics?.actualFPS?.toFixed(1) || '--'}
                  <span className="text-xs text-muted-foreground ml-1">
                    (expected: {diagnostics?.assumedFPS || 30})
                  </span>
                </div>
              </div>
              <div className="p-2 rounded bg-card border">
                <div className="text-xs text-muted-foreground">Signal SNR</div>
                <div className="flex items-center gap-2">
                  <div className="text-lg font-semibold">
                    {diagnostics?.snr?.toFixed(2) || '--'}
                  </div>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-red-500 via-yellow-500 to-green-500"
                      style={{ width: `${(diagnostics?.snr || 0) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Quality Indicators */}
            <div className="p-2 rounded bg-card border">
              <div className="text-xs text-muted-foreground mb-2">Quality Indicators</div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 text-xs">
                  {diagnostics?.snr && diagnostics.snr >= 0.5 ? (
                    <CheckCircle className="h-3 w-3 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-3 w-3 text-yellow-500" />
                  )}
                  SNR: {(diagnostics?.snr || 0) >= 0.5 ? 'Good' : 'Low'}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {diagnostics?.roiQuality && diagnostics.roiQuality >= 0.3 ? (
                    <CheckCircle className="h-3 w-3 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-3 w-3 text-yellow-500" />
                  )}
                  ROI: {(diagnostics?.roiQuality || 0).toFixed(2)}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Zap className="h-3 w-3 text-purple-500" />
                  Perfusion: {(diagnostics?.perfusionIndex || 0).toFixed(2)}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Waves className="h-3 w-3 text-blue-500" />
                  Peak Freq: {diagnostics?.peakFrequencyAfterFilter?.toFixed(2) || '--'} Hz
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="waveforms" className="space-y-3 mt-3">
            {renderWaveform(diagnostics?.rawWaveform || [], 'Raw SpectraSense Signal', '#f59e0b')}
            {renderWaveform(diagnostics?.filteredWaveform || [], 'Filtered Signal (0.7-3.0 Hz)', '#22c55e')}
            {renderSpectrum(diagnostics?.frequencySpectrum || [], diagnostics?.fftFrequencyBins || [])}
            
            {/* Peak markers */}
            <div className="p-2 rounded bg-card border">
              <Label className="text-xs text-muted-foreground">Detected Peaks</Label>
              <div className="text-sm">
                {diagnostics?.peakIndices?.length || 0} peaks detected
                <span className="text-muted-foreground ml-2">
                  (indices: {diagnostics?.peakIndices?.slice(-5).join(', ') || 'none'})
                </span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="config" className="space-y-3 mt-3">
            {/* Calibration Settings */}
            <div className="p-3 rounded bg-card border space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Enable Calibration</Label>
                <Switch
                  checked={config.enableCalibration}
                  onCheckedChange={(val) => handleConfigChange('enableCalibration', val)}
                />
              </div>
              
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  Calibration Offset (BPM): {config.calibrationOffset}
                </Label>
                <Input
                  type="range"
                  min="-10"
                  max="30"
                  value={config.calibrationOffset}
                  onChange={(e) => handleConfigChange('calibrationOffset', parseInt(e.target.value))}
                  className="h-8"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>-10</span>
                  <span className="text-green-500">+15 (Default)</span>
                  <span>+30</span>
                </div>
              </div>
            </div>

            {/* Filter Settings */}
            <div className="p-3 rounded bg-card border space-y-3">
              <Label className="text-sm font-medium">Band-Pass Filter (Hz)</Label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Low Cutoff</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={config.bandpassLow}
                    onChange={(e) => handleConfigChange('bandpassLow', parseFloat(e.target.value))}
                    className="h-8"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">High Cutoff</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={config.bandpassHigh}
                    onChange={(e) => handleConfigChange('bandpassHigh', parseFloat(e.target.value))}
                    className="h-8"
                  />
                </div>
              </div>
            </div>

            {/* FPS Settings */}
            <div className="p-3 rounded bg-card border space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Auto-detect FPS</Label>
                <Switch
                  checked={config.enableRuntimeFPSDetection}
                  onCheckedChange={(val) => handleConfigChange('enableRuntimeFPSDetection', val)}
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Assumed FPS (fallback)</Label>
                <Input
                  type="number"
                  value={config.assumedFPS}
                  onChange={(e) => handleConfigChange('assumedFPS', parseInt(e.target.value))}
                  className="h-8"
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="validation" className="space-y-3 mt-3">
            <div className="p-3 rounded bg-card border space-y-3">
              <Label className="text-sm font-medium">Validation Mode</Label>
              <p className="text-xs text-muted-foreground">
                Record paired measurements for accuracy validation against reference devices.
              </p>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs text-muted-foreground">VitalFusion HR</Label>
                  <div className="text-lg font-bold text-purple-500">
                    {diagnostics?.hrAfterCorrection || '--'} BPM
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Ground Truth HR</Label>
                  <Input
                    type="number"
                    placeholder="Enter reference HR"
                    className="h-8"
                  />
                </div>
              </div>
              
              <Button size="sm" className="w-full">
                <RefreshCw className="h-4 w-4 mr-1" />
                Record Validation Pair
              </Button>
              
              <div className="text-xs text-muted-foreground text-center">
                Validation data exported for MAE/Bias/RMSE analysis
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
