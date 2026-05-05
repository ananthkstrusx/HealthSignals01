import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Save, RefreshCw, Activity } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useCircadianOptional } from '@/contexts/CircadianRhythmContext';

interface WeightConfig {
  hrvDrift: number;
  sleepDeviation: number;
  biomarkerVariability: number;
  fatigueProjection: number;
}

const DynamicWeightAdjuster: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const circadianData = useCircadianOptional();
  const raiScore = circadianData?.raiScore;
  const circadianLoading = circadianData?.isLoading || false;
  
  const [weights, setWeights] = useState<WeightConfig>({
    hrvDrift: 0.4,
    sleepDeviation: 0.3,
    biomarkerVariability: 0.2,
    fatigueProjection: 0.1
  });
  
  const [calculatedRAI, setCalculatedRAI] = useState<number>(0);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Update RAI when circadian data changes or weights change
  useEffect(() => {
    // Use real circadian RAI score if available, otherwise calculate based on weights
    if (raiScore?.rai_score) {
      setCalculatedRAI(Number((raiScore.rai_score * 100).toFixed(1)));
    } else {
      const newRAI = calculateRAI(weights);
      setCalculatedRAI(newRAI);
    }
    setHasUnsavedChanges(true);
  }, [weights, raiScore]);

  const getRAIColor = (value: number) => {
    if (value > 70) return 'text-green-600';
    if (value >= 41) return 'text-amber-600';
    return 'text-red-600';
  };

  const getRAIStatus = (value: number) => {
    if (value > 70) return 'Normal';
    if (value >= 41) return 'Amber';
    return 'Red';
  };

  const calculateRAI = (weightConfig: WeightConfig): number => {
    // Fallback RAI calculation when real circadian data is not available
    // This provides a weighted estimate based on biomarker adjustments
    const baseRAI = 46.2; // Use same baseline as ScanResultsVisualization fallback
    const weightedScore = 
      (weightConfig.hrvDrift * 85) +
      (weightConfig.sleepDeviation * 78) +
      (weightConfig.biomarkerVariability * 82) +
      (weightConfig.fatigueProjection * 65);
    
    return Math.round((baseRAI + weightedScore * 0.3) * 10) / 10;
  };

  const handleWeightChange = (key: keyof WeightConfig, value: number[]) => {
    setWeights(prev => ({
      ...prev,
      [key]: value[0]
    }));
  };

  const handleSave = async () => {
    if (!user?.id) return;
    
    setIsSaving(true);
    try {
      // Simulate API call to save weights
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock POST to /v1/rai/update_weights
      console.log('Saving weights:', {
        subject_id: user.id,
        weights: weights
      });
      
      setHasUnsavedChanges(false);
      toast({
        title: "Weights Updated",
        description: `RAI weights saved successfully. New RAI: ${calculatedRAI}`,
      });
    } catch (error) {
      toast({
        title: "Save Failed",
        description: "Failed to update RAI weights. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setWeights({
      hrvDrift: 0.4,
      sleepDeviation: 0.3,
      biomarkerVariability: 0.2,
      fatigueProjection: 0.1
    });
    setHasUnsavedChanges(false);
    toast({
      title: "Weights Reset",
      description: "RAI weights restored to default values",
    });
  };

  const weightSum = Object.values(weights).reduce((sum, val) => sum + val, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Dynamic Weight Adjuster
          </div>
          <Badge variant={hasUnsavedChanges ? "secondary" : "outline"} className={getRAIColor(calculatedRAI)}>
            RAI: {circadianLoading ? "..." : `${calculatedRAI}% (${getRAIStatus(calculatedRAI)})`}
          </Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Adjust biomarker weights to personalize RAI calculation. Weights sum: {weightSum.toFixed(2)}
          {raiScore && <span className="block mt-1 text-green-600">✓ Using real circadian RAI data</span>}
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-6">
          {/* HRV Drift Weight */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label htmlFor="hrv-drift">HRV Drift</Label>
              <Badge variant="outline">{weights.hrvDrift.toFixed(2)}</Badge>
            </div>
            <Slider
              id="hrv-drift"
              min={0}
              max={1}
              step={0.05}
              value={[weights.hrvDrift]}
              onValueChange={(value) => handleWeightChange('hrvDrift', value)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Impact of heart rate variability changes on readiness assessment
            </p>
          </div>

          {/* Sleep Deviation Weight */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label htmlFor="sleep-deviation">Sleep Deviation</Label>
              <Badge variant="outline">{weights.sleepDeviation.toFixed(2)}</Badge>
            </div>
            <Slider
              id="sleep-deviation"
              min={0}
              max={1}
              step={0.05}
              value={[weights.sleepDeviation]}
              onValueChange={(value) => handleWeightChange('sleepDeviation', value)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Weight of sleep quality and duration deviations from personal baseline
            </p>
          </div>

          {/* Biomarker Variability Weight */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label htmlFor="biomarker-variability">Biomarker Variability</Label>
              <Badge variant="outline">{weights.biomarkerVariability.toFixed(2)}</Badge>
            </div>
            <Slider
              id="biomarker-variability"
              min={0}
              max={1}
              step={0.05}
              value={[weights.biomarkerVariability]}
              onValueChange={(value) => handleWeightChange('biomarkerVariability', value)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Influence of biomarker fluctuations on overall readiness score
            </p>
          </div>

          {/* Fatigue Projection Weight */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label htmlFor="fatigue-projection">Fatigue Projection</Label>
              <Badge variant="outline">{weights.fatigueProjection.toFixed(2)}</Badge>
            </div>
            <Slider
              id="fatigue-projection"
              min={0}
              max={1}
              step={0.05}
              value={[weights.fatigueProjection]}
              onValueChange={(value) => handleWeightChange('fatigueProjection', value)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Predictive weight for projected fatigue based on historical patterns
            </p>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex gap-3 pt-4 border-t">
          <Button 
            onClick={handleSave} 
            disabled={!hasUnsavedChanges || isSaving}
            className="flex items-center gap-2"
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Weights'}
          </Button>
          <Button 
            variant="outline" 
            onClick={handleReset}
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Reset to Default
          </Button>
        </div>

        {/* Weight Summary */}
        <div className="bg-muted/50 rounded-lg p-4 space-y-2">
          <div className="text-sm font-medium">Current Configuration</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>HRV Drift: {weights.hrvDrift.toFixed(2)}</div>
            <div>Sleep Deviation: {weights.sleepDeviation.toFixed(2)}</div>
            <div>Biomarker Variability: {weights.biomarkerVariability.toFixed(2)}</div>
            <div>Fatigue Projection: {weights.fatigueProjection.toFixed(2)}</div>
          </div>
          <div className="text-sm font-medium pt-2 border-t">
            Calculated RAI: <span className={getRAIColor(calculatedRAI)}>{circadianLoading ? "Loading..." : `${calculatedRAI}% (${getRAIStatus(calculatedRAI)})`}</span>
            {raiScore && <span className="text-green-600 text-xs block">Real circadian data</span>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default DynamicWeightAdjuster;