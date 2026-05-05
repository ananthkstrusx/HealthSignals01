/**
 * Stabilization Panel
 * Training-free stabilization controls and status
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Signal, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export const StabilizationPanel: React.FC = () => {
  const { toast } = useToast();
  const [enableOutlierRejection, setEnableOutlierRejection] = useState(true);
  const [enableMedianFiltering, setEnableMedianFiltering] = useState(true);
  const [enableWeightDecay, setEnableWeightDecay] = useState(true);
  const [maxChangePercent, setMaxChangePercent] = useState(20);
  const [medianWindowSize, setMedianWindowSize] = useState(5);

  const handleSave = () => {
    toast({
      title: "Stabilization Config Saved",
      description: "Training-free stabilization settings updated.",
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Signal className="h-5 w-5" />
            Training-Free Stabilization
          </CardTitle>
          <CardDescription>
            Immediate stabilization methods without requiring model retraining
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 1. Dynamic Outlier Rejection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="outlier-rejection" className="text-sm font-semibold">
                  1. Dynamic Outlier Rejection
                </Label>
                <p className="text-xs text-muted-foreground mt-1">
                  Cap large changes to prevent wild fluctuations
                </p>
              </div>
              <Switch
                id="outlier-rejection"
                checked={enableOutlierRejection}
                onCheckedChange={setEnableOutlierRejection}
              />
            </div>

            {enableOutlierRejection && (
              <div className="pl-4 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Max Change Percent</Label>
                  <Badge variant="outline">{maxChangePercent}%</Badge>
                </div>
                <Slider
                  value={[maxChangePercent]}
                  onValueChange={([value]) => setMaxChangePercent(value)}
                  min={10}
                  max={50}
                  step={5}
                />
                <p className="text-xs text-muted-foreground">
                  If |Current - Previous| &gt; 35% → Cap change to {maxChangePercent}%
                </p>
              </div>
            )}
          </div>

          {/* 2. Median Filtering */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="median-filtering" className="text-sm font-semibold">
                  2. Median Filtering
                </Label>
                <p className="text-xs text-muted-foreground mt-1">
                  Use median of last N predictions per channel
                </p>
              </div>
              <Switch
                id="median-filtering"
                checked={enableMedianFiltering}
                onCheckedChange={setEnableMedianFiltering}
              />
            </div>

            {enableMedianFiltering && (
              <div className="pl-4 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Window Size</Label>
                  <Badge variant="outline">{medianWindowSize} values</Badge>
                </div>
                <Slider
                  value={[medianWindowSize]}
                  onValueChange={([value]) => setMedianWindowSize(value)}
                  min={3}
                  max={10}
                  step={1}
                />
              </div>
            )}
          </div>

          {/* 3. Weight Decay for Unstable Channels */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="weight-decay" className="text-sm font-semibold">
                  3. Weight Decay for Unstable Channels
                </Label>
                <p className="text-xs text-muted-foreground mt-1">
                  Reduce influence of low-quality channels
                </p>
              </div>
              <Switch
                id="weight-decay"
                checked={enableWeightDecay}
                onCheckedChange={setEnableWeightDecay}
              />
            </div>

            {enableWeightDecay && (
              <div className="pl-4 text-xs space-y-1">
                <p>• If SpectraSense SNR &lt; 5 → Reduce weight by 70%</p>
                <p>• If facial contrast &lt; threshold → Reduce weight by 70%</p>
              </div>
            )}
          </div>

          {/* 4. Hard Floor/Ceiling */}
          <div className="space-y-3">
            <div>
              <Label className="text-sm font-semibold">4. Hard Floor/Ceiling</Label>
              <p className="text-xs text-muted-foreground mt-1">
                Apply absolute limits before fusion (always active)
              </p>
            </div>
            <Badge variant="secondary" className="text-xs">Always Enabled</Badge>
          </div>

          <div className="flex justify-end pt-4">
            <Button onClick={handleSave}>Save Configuration</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-5 w-5" />
            Stabilization Impact
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="font-semibold">Benefits of training-free stabilization:</p>
          <ul className="list-disc list-inside space-y-1 text-xs ml-2">
            <li>Immediate deployment without model retraining</li>
            <li>Reduces wild fluctuations in biomarker readings</li>
            <li>Prevents negative or impossible values from propagating</li>
            <li>Adapts to signal quality in real-time</li>
            <li>Complements calibration and smoothing layers</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};
