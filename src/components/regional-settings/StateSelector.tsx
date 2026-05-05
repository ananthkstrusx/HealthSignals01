
import React from 'react';
import { Label } from "@/components/ui/label";
import { MapPin } from 'lucide-react';
import { StateInfo } from '@/types/regional-settings';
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

interface StateSelectorProps {
  selectedState: string | undefined;
  onStateChange: (value: string) => void;
  disabled: boolean;
  states: StateInfo[];
}

const StateSelector: React.FC<StateSelectorProps> = ({
  selectedState,
  onStateChange,
  disabled,
  states
}) => {
  return (
    <div className="space-y-2 min-h-[96px]">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <Label htmlFor="state">State/Province</Label>
      </div>
      {states.length === 0 && disabled ? (
        <Skeleton className="h-10 w-full" />
      ) : (
        <Select
          value={selectedState}
          onValueChange={onStateChange}
          disabled={disabled}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a state/province" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>States/Provinces</SelectLabel>
              {states.map((state) => (
                <SelectItem key={state.code} value={state.code}>
                  {state.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
      <div className="text-sm text-muted-foreground">
        Select your state or province
      </div>
    </div>
  );
};

export default StateSelector;
