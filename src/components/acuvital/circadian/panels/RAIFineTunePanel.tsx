/**
 * RAI Fine-Tune Panel (Super User Only)
 * 
 * RAI weight adjustment controls
 * Sliders for HRV Drift, Sleep Deviation, Biomarker Variability, Fatigue Projection
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Sliders, Save, RotateCcw, Shield, History } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface RAIWeight {
  id: string;
  label: string;
  description: string;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
}

const defaultWeights: RAIWeight[] = [
  { 
    id: 'hrv_drift', 
    label: 'HRV Phase Drift', 
    description: 'Weight for HRV timing shifts',
    defaultValue: 0.4, 
    min: 0, 
    max: 1, 
    step: 0.05 
  },
  { 
    id: 'sleep_deviation', 
    label: 'Sleep Deviation', 
    description: 'Weight for sleep pattern variance',
    defaultValue: 0.3, 
    min: 0, 
    max: 1, 
    step: 0.05 
  },
  { 
    id: 'biomarker_variability', 
    label: 'Biomarker Variability', 
    description: 'Weight for physiological fluctuations',
    defaultValue: 0.2, 
    min: 0, 
    max: 1, 
    step: 0.05 
  },
  { 
    id: 'fatigue_projection', 
    label: 'Fatigue Projection', 
    description: 'Weight for predicted fatigue impact',
    defaultValue: 0.1, 
    min: 0, 
    max: 1, 
    step: 0.05 
  },
];

export function RAIFineTunePanel() {
  const { toast } = useToast();
  const [weights, setWeights] = useState<Record<string, number>>(
    defaultWeights.reduce((acc, w) => ({ ...acc, [w.id]: w.defaultValue }), {})
  );
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const handleWeightChange = (id: string, value: number[]) => {
    setWeights(prev => ({ ...prev, [id]: value[0] }));
    setHasChanges(true);
  };

  const handleReset = () => {
    setWeights(defaultWeights.reduce((acc, w) => ({ ...acc, [w.id]: w.defaultValue }), {}));
    setHasChanges(false);
    toast({
      title: "Weights Reset",
      description: "All weights have been restored to defaults",
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Simulate API call - in production this would POST to /v1/rai/update_weights
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: "Weights Saved",
        description: "RAI calculation weights have been updated",
      });
      setHasChanges(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save weights. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate total weight for validation
  const totalWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);
  const isValidTotal = Math.abs(totalWeight - 1.0) < 0.01;

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg text-united-navy flex items-center gap-2">
                <Sliders className="h-5 w-5 text-united-gold" />
                RAI Fine-Tuning Controls
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Adjust weights for RAI calculation components
              </CardDescription>
            </div>
            <Badge className="bg-united-navy text-white">Super User</Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Weight Sliders */}
      <Card className="border-united-blue-light/50">
        <CardContent className="p-4 space-y-6">
          {defaultWeights.map((weight) => (
            <div key={weight.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-united-navy dark:text-foreground">
                    {weight.label}
                  </span>
                  <p className="text-xs text-muted-foreground">{weight.description}</p>
                </div>
                <Badge 
                  variant="outline" 
                  className={cn(
                    "min-w-[60px] justify-center",
                    weights[weight.id] !== weight.defaultValue 
                      ? "border-united-gold text-united-gold" 
                      : ""
                  )}
                >
                  {(weights[weight.id] * 100).toFixed(0)}%
                </Badge>
              </div>
              <Slider
                value={[weights[weight.id]]}
                onValueChange={(value) => handleWeightChange(weight.id, value)}
                min={weight.min}
                max={weight.max}
                step={weight.step}
                className="[&>span:first-child]:bg-united-blue-muted [&_[role=slider]]:bg-united-gold [&>span:first-child_span]:bg-united-navy"
              />
            </div>
          ))}

          {/* Total Weight Indicator */}
          <div className={cn(
            "flex items-center justify-between p-3 rounded-lg",
            isValidTotal ? "bg-green-50 dark:bg-green-900/20" : "bg-red-50 dark:bg-red-900/20"
          )}>
            <span className="text-sm font-medium">Total Weight</span>
            <Badge 
              variant={isValidTotal ? "default" : "destructive"}
              className={isValidTotal ? "bg-green-600" : ""}
            >
              {(totalWeight * 100).toFixed(0)}%
            </Badge>
          </div>
          
          {!isValidTotal && (
            <p className="text-xs text-red-600">
              Weights should sum to 100% for proper RAI calculation
            </p>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="outline"
          onClick={handleReset}
          className="gap-2 border-united-blue-light"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Defaults
        </Button>
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 border-united-blue-light"
          >
            <History className="h-4 w-4" />
            History
          </Button>
          <Button
            onClick={handleSave}
            disabled={!hasChanges || !isValidTotal || isSaving}
            className="gap-2 bg-united-gold hover:bg-united-gold/90 text-united-navy"
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Weights'}
          </Button>
        </div>
      </div>

      {/* Compliance Footer */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-1">
        <Shield className="h-3 w-3" />
        <span>Super User Access Only. Changes affect RAI calculations for this user.</span>
      </div>
    </div>
  );
}

export default RAIFineTunePanel;
