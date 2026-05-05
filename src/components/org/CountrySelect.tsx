
import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { REGION_COUNTRIES } from '@/types/regional-settings/countries';
import type { AppRegion } from '@/types/regional-settings/baseTypes';

interface CountrySelectProps {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

const ORDERED_REGIONS: AppRegion[] = [
  'North America',
  'South America',
  'Europe',
  'Asia',
  'Middle East',
  'Africa',
  'Oceania',
];

export const CountrySelect: React.FC<CountrySelectProps> = ({ value, onChange, disabled, placeholder }) => {
  return (
    <Select value={value || ''} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger>
        <SelectValue placeholder={placeholder || "Select country"} />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {ORDERED_REGIONS.map((region) => (
          <div key={region}>
            {/* Visual section label */}
            <SelectItem value={`__section__${region}`} disabled className="font-semibold text-muted-foreground">
              — {region} —
            </SelectItem>
            {REGION_COUNTRIES[region].map((c) => (
              <SelectItem key={`${region}-${c.code}`} value={c.name}>
                {c.name}
              </SelectItem>
            ))}
          </div>
        ))}
      </SelectContent>
    </Select>
  );
};

export default CountrySelect;
