import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Clock, Sunrise, Sunset, Moon, Sun } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const ChronotypeFineTune: React.FC = () => {
  const { toast } = useToast();
  
  const [chronotypeWeight, setChronotypeWeight] = useState<number>(0.5); // 0 = Morning, 1 = Evening
  const [circadianOffset, setCircadianOffset] = useState<number>(0); // Hours offset from standard
  const [optimalWindow, setOptimalWindow] = useState<string>('06:00 - 14:00');

  // Calculate chronotype label and optimal duty window
  const getChronotypeLabel = (weight: number): string => {
    if (weight < 0.3) return 'Strong Morning Type';
    if (weight < 0.45) return 'Moderate Morning Type';
    if (weight < 0.55) return 'Neutral';
    if (weight < 0.7) return 'Moderate Evening Type';
    return 'Strong Evening Type';
  };

  const calculateOptimalWindow = (weight: number, offset: number): string => {
    // Base window for neutral chronotype: 08:00 - 16:00
    let startHour = 8 + offset;
    let endHour = 16 + offset;
    
    // Adjust based on chronotype weight
    if (weight < 0.5) {
      // Morning type - shift earlier
      const adjustment = (0.5 - weight) * 4;
      startHour -= adjustment;
      endHour -= adjustment;
    } else {
      // Evening type - shift later
      const adjustment = (weight - 0.5) * 4;
      startHour += adjustment;
      endHour += adjustment;
    }
    
    // Keep within 24-hour format
    startHour = ((startHour % 24) + 24) % 24;
    endHour = ((endHour % 24) + 24) % 24;
    
    const formatHour = (hour: number) => {
      const h = Math.floor(hour);
      const m = Math.round((hour - h) * 60);
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    };
    
    return `${formatHour(startHour)} - ${formatHour(endHour)}`;
  };

  const handleChronotypeChange = (value: number[]) => {
    const newWeight = value[0];
    setChronotypeWeight(newWeight);
    
    // Update optimal window
    const newWindow = calculateOptimalWindow(newWeight, circadianOffset);
    setOptimalWindow(newWindow);
  };

  const handleOffsetChange = (value: number[]) => {
    const newOffset = value[0];
    setCircadianOffset(newOffset);
    
    // Update optimal window
    const newWindow = calculateOptimalWindow(chronotypeWeight, newOffset);
    setOptimalWindow(newWindow);
  };

  const handleSave = async () => {
    try {
      // Simulate API call to save chronotype settings
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('Saving chronotype settings:', {
        chronotype_weight: chronotypeWeight,
        circadian_offset: circadianOffset,
        optimal_window: optimalWindow
      });
      
      toast({
        title: "Chronotype Updated",
        description: `Settings saved. New optimal duty window: ${optimalWindow}`,
      });
    } catch (error) {
      toast({
        title: "Save Failed",
        description: "Failed to update chronotype settings. Please try again.",
        variant: "destructive"
      });
    }
  };

  const getChronotypeIcon = (weight: number) => {
    if (weight < 0.3) return <Sunrise className="h-5 w-5 text-orange-500" />;
    if (weight < 0.45) return <Sun className="h-5 w-5 text-yellow-500" />;
    if (weight < 0.55) return <Clock className="h-5 w-5 text-blue-500" />;
    if (weight < 0.7) return <Sunset className="h-5 w-5 text-purple-500" />;
    return <Moon className="h-5 w-5 text-indigo-500" />;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Chronotype Fine-Tuning
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Personalize RAI calculation based on your circadian preferences and optimal performance windows
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Chronotype Weight Slider */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Label htmlFor="chronotype-slider">Chronotype Preference</Label>
            <div className="flex items-center gap-2">
              {getChronotypeIcon(chronotypeWeight)}
              <Badge variant="outline">{getChronotypeLabel(chronotypeWeight)}</Badge>
            </div>
          </div>
          
          <div className="space-y-2">
            <Slider
              id="chronotype-slider"
              min={0}
              max={1}
              step={0.05}
              value={[chronotypeWeight]}
              onValueChange={handleChronotypeChange}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Sunrise className="h-3 w-3" />
                Morning Type
              </span>
              <span className="flex items-center gap-1">
                <Moon className="h-3 w-3" />
                Evening Type
              </span>
            </div>
          </div>
        </div>

        {/* Circadian Phase Offset */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Label htmlFor="offset-slider">Circadian Phase Offset</Label>
            <Badge variant="outline">
              {circadianOffset >= 0 ? '+' : ''}{circadianOffset.toFixed(1)}h
            </Badge>
          </div>
          
          <Slider
            id="offset-slider"
            min={-4}
            max={4}
            step={0.5}
            value={[circadianOffset]}
            onValueChange={handleOffsetChange}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>4h Earlier</span>
            <span>Standard</span>
            <span>4h Later</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Adjust for timezone changes, shift work, or personal schedule preferences
          </p>
        </div>

        {/* Optimal Duty Window Display */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <div className="text-sm text-muted-foreground">Optimal Duty Window</div>
              <div className="text-2xl font-bold text-primary">{optimalWindow}</div>
              <p className="text-xs text-muted-foreground">
                Recommended operational hours based on your chronotype
              </p>
            </div>
          </CardContent>
        </Card>

        {/* RAI Impact Preview */}
        <div className="bg-muted/50 rounded-lg p-4 space-y-3">
          <div className="text-sm font-medium">RAI Impact Preview</div>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-muted-foreground">Peak Performance</div>
              <div className="font-medium">
                {chronotypeWeight < 0.5 ? 'Morning Hours' : 'Evening Hours'}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">RAI Boost Window</div>
              <div className="font-medium">{optimalWindow}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Phase Adjustment</div>
              <div className="font-medium">
                {circadianOffset === 0 ? 'Standard' : `${circadianOffset >= 0 ? '+' : ''}${circadianOffset}h`}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground">Sleep Quality Weight</div>
              <div className="font-medium">
                {chronotypeWeight < 0.3 ? 'High (Early)' : chronotypeWeight > 0.7 ? 'High (Late)' : 'Moderate'}
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <Button onClick={handleSave} className="w-full">
          <Clock className="h-4 w-4 mr-2" />
          Update Chronotype Settings
        </Button>
      </CardContent>
    </Card>
  );
};

export default ChronotypeFineTune;
