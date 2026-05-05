
import React from 'react';
import { Label } from "@/components/ui/label";
import { Building } from 'lucide-react';
import { CityInfo } from '@/types/regional-settings';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from "@/components/ui/skeleton";

interface CitySelectorProps {
  selectedCity: string | undefined;
  onCityChange: (value: string) => void;
  disabled: boolean;
  cities: CityInfo[];
}

const CitySelector: React.FC<CitySelectorProps> = ({
  selectedCity,
  onCityChange,
  disabled,
  cities
}) => {
  return (
    <div className="space-y-2 min-h-[96px]">
      <div className="flex items-center gap-2">
        <Building className="h-4 w-4 text-muted-foreground" />
        <Label htmlFor="city">City</Label>
      </div>
      {cities.length === 0 && disabled ? (
        <Skeleton className="h-10 w-full" />
      ) : (
        <Select
          value={selectedCity}
          onValueChange={onCityChange}
          disabled={disabled}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a city" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Cities</SelectLabel>
              {cities.map((city) => (
                <SelectItem key={city.code} value={city.code}>
                  {city.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
      <div className="text-sm text-muted-foreground">
        Select your city
      </div>
    </div>
  );
};

export default CitySelector;
