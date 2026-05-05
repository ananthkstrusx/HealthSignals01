
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface BodyRegionSelectorProps {
  selectedRegion: string;
  onRegionChange: (region: string) => void;
  selectedSpecificArea: string;
  onSpecificAreaChange: (area: string) => void;
}

const BODY_REGIONS = {
  head: ['forehead', 'left_cheek', 'right_cheek', 'nose', 'chin', 'neck'],
  torso: ['chest', 'upper_back', 'lower_back', 'abdomen', 'left_shoulder', 'right_shoulder'],
  arms: ['left_upper_arm', 'right_upper_arm', 'left_forearm', 'right_forearm', 'left_hand', 'right_hand'],
  legs: ['left_thigh', 'right_thigh', 'left_calf', 'right_calf', 'left_foot', 'right_foot']
};

export const BodyRegionSelector: React.FC<BodyRegionSelectorProps> = ({
  selectedRegion,
  onRegionChange,
  selectedSpecificArea,
  onSpecificAreaChange
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label>Body Region *</Label>
        <Select value={selectedRegion} onValueChange={onRegionChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select body region" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="head">Head & Neck</SelectItem>
            <SelectItem value="torso">Torso</SelectItem>
            <SelectItem value="arms">Arms & Hands</SelectItem>
            <SelectItem value="legs">Legs & Feet</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Specific Area *</Label>
        <Select 
          value={selectedSpecificArea} 
          onValueChange={onSpecificAreaChange}
          disabled={!selectedRegion}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select specific area" />
          </SelectTrigger>
          <SelectContent>
            {selectedRegion && BODY_REGIONS[selectedRegion as keyof typeof BODY_REGIONS]?.map((area) => (
              <SelectItem key={area} value={area}>
                {area.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};
