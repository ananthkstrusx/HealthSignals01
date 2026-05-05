
import React from 'react';
import { Label } from "@/components/ui/label";
import { MapPin } from 'lucide-react';
import { CountryInfo } from '@/types/regional-settings';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface CountrySelectorProps {
  selectedCountry: string | undefined;
  onCountryChange: (value: string) => void;
  disabled: boolean;
  countries: CountryInfo[];
}

const CountrySelector: React.FC<CountrySelectorProps> = ({
  selectedCountry,
  onCountryChange,
  disabled,
  countries
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <Label htmlFor="country">Country</Label>
      </div>
      <Select
        value={selectedCountry}
        onValueChange={onCountryChange}
        disabled={disabled}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select a country" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Countries</SelectLabel>
            {countries.map((country) => (
              <SelectItem key={country.code} value={country.code}>
                {country.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <div className="text-sm text-muted-foreground">
        Select your specific country within the region
      </div>
    </div>
  );
};

export default CountrySelector;
