
import React from 'react';
import { Label } from "@/components/ui/label";
import { Globe } from 'lucide-react';
import { AppRegion } from '@/types/regional-settings';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface RegionSelectorProps {
  selectedRegion: AppRegion | undefined;
  onRegionChange: (value: string) => void;
  disabled: boolean;
  regions: AppRegion[];
}

const RegionSelector: React.FC<RegionSelectorProps> = ({
  selectedRegion,
  onRegionChange,
  disabled,
  regions
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Globe className="h-4 w-4 text-muted-foreground" />
        <Label htmlFor="region">Region</Label>
      </div>
      <Select
        value={selectedRegion}
        onValueChange={onRegionChange}
        disabled={disabled}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select a region" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Regions</SelectLabel>
            {regions.map((region) => (
              <SelectItem key={region} value={region}>
                {region}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <div className="text-sm text-muted-foreground">
        Select your geographical region
      </div>
    </div>
  );
};

export default RegionSelector;
