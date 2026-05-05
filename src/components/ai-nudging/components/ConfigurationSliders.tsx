
import React from 'react';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';

interface ConfigurationSlidersProps {
  motivationScore: number[];
  abilityScore: number[];
  setMotivationScore: (value: number[]) => void;
  setAbilityScore: (value: number[]) => void;
}

const ConfigurationSliders: React.FC<ConfigurationSlidersProps> = ({
  motivationScore,
  abilityScore,
  setMotivationScore,
  setAbilityScore
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-3">
        <Label>User Motivation Level: {motivationScore[0]}/10</Label>
        <Slider
          value={motivationScore}
          onValueChange={setMotivationScore}
          min={1}
          max={10}
          step={1}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">
          How motivated is the user to perform this behavior?
        </p>
      </div>
      
      <div className="space-y-3">
        <Label>User Ability Level: {abilityScore[0]}/10</Label>
        <Slider
          value={abilityScore}
          onValueChange={setAbilityScore}
          min={1}
          max={10}
          step={1}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">
          How easy is it for the user to perform this behavior?
        </p>
      </div>
    </div>
  );
};

export default ConfigurationSliders;
