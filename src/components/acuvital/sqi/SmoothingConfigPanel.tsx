/**
 * Smoothing Config Panel
 * Adjust EMA alpha values and view SQI-adaptive behavior
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Sliders } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export const SmoothingConfigPanel: React.FC = () => {
  const { toast } = useToast();
  const [alphaRPPG, setAlphaRPPG] = useState(0.3);
  const [alphaFacial, setAlphaFacial] = useState(0.3);
  const [alphaFusion, setAlphaFusion] = useState(0.4);

  const handleSave = () => {
    toast({
      title: "Smoothing Config Saved",
      description: "EMA alpha values have been updated.",
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sliders className="h-5 w-5" />
            Multi-Stage EMA Smoothing Configuration
          </CardTitle>
          <CardDescription>
            Configure exponential moving average alpha values for three-stage smoothing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Stage 1: SpectraSense Channel */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Stage 1: SpectraSense Channel EMA</Label>
              <Badge variant="outline">{alphaRPPG.toFixed(2)}</Badge>
            </div>
            <Slider
              value={[alphaRPPG]}
              onValueChange={([value]) => setAlphaRPPG(value)}
              min={0.1}
              max={1.0}
              step={0.05}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              SpectraSense_Smoothed = α × Raw_SpectraSense + (1 - α) × Prev_SpectraSense
            </p>
          </div>

          {/* Stage 2: Facial Channel */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Stage 2: Facial Channel EMA</Label>
              <Badge variant="outline">{alphaFacial.toFixed(2)}</Badge>
            </div>
            <Slider
              value={[alphaFacial]}
              onValueChange={([value]) => setAlphaFacial(value)}
              min={0.1}
              max={1.0}
              step={0.05}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Facial_Smoothed = α × Raw_facial + (1 - α) × Prev_facial
            </p>
          </div>

          {/* Stage 3: Fusion Level */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Stage 3: Fusion-Level EMA</Label>
              <Badge variant="outline">{alphaFusion.toFixed(2)}</Badge>
            </div>
            <Slider
              value={[alphaFusion]}
              onValueChange={([value]) => setAlphaFusion(value)}
              min={0.1}
              max={1.0}
              step={0.05}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Final = α × FusionOutput + (1 - α) × Prev_Final
            </p>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSave}>Save Configuration</Button>
          </div>
        </CardContent>
      </Card>

      {/* SQI-Adaptive Behavior */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">SQI-Adaptive Alpha Adjustment</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <p className="font-semibold">Automatic adjustments based on VF-SQI:</p>
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-2">
                <Badge variant="destructive" className="text-xs">VF-SQI &lt; 50</Badge>
                <span>→ Alphas reduced by 40% (more smoothing for noisy signals)</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">VF-SQI 50-80</Badge>
                <span>→ Base alpha values used</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="default" className="text-xs">VF-SQI &gt; 80</Badge>
                <span>→ Alphas increased by 20% (more responsive for high-quality signals)</span>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-muted rounded text-xs">
            <strong>Effect:</strong> Lower alpha = more smoothing (slower response), Higher alpha = less smoothing (faster response)
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
