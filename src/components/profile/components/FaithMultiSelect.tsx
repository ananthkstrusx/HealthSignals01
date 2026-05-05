import React from 'react';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

interface FaithMultiSelectProps {
  selectedFaiths: string[];
  onChange: (faiths: string[]) => void;
  disabled?: boolean;
}

const FAITH_OPTIONS = [
  { value: 'islam', label: 'Islam' },
  { value: 'christianity', label: 'Christianity' },
  { value: 'hinduism', label: 'Hinduism' },
  { value: 'buddhism', label: 'Buddhism' },
  { value: 'judaism', label: 'Judaism' },
  { value: 'sikhism', label: 'Sikhism' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' }
];

const FaithMultiSelect: React.FC<FaithMultiSelectProps> = ({
  selectedFaiths = [],
  onChange,
  disabled = false
}) => {
  const handleToggle = (faithValue: string) => {
    if (disabled) return;
    
    const currentFaiths = [...selectedFaiths];
    const index = currentFaiths.indexOf(faithValue);
    
    if (index > -1) {
      currentFaiths.splice(index, 1);
    } else {
      currentFaiths.push(faithValue);
    }
    
    onChange(currentFaiths);
  };

  return (
    <div>
      <Label className="mb-3 block">Faith / Religion (Optional)</Label>
      <div className="flex flex-wrap gap-4 p-4 border rounded-md bg-background/50">
        {FAITH_OPTIONS.map((option) => (
          <div key={option.value} className="flex items-center space-x-2">
            <Checkbox
              id={`faith-${option.value}`}
              checked={selectedFaiths.includes(option.value)}
              onCheckedChange={() => handleToggle(option.value)}
              disabled={disabled}
            />
            <Label
              htmlFor={`faith-${option.value}`}
              className="text-sm font-normal cursor-pointer"
            >
              {option.label}
            </Label>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-2">
        Faith information is optional and used only to provide culturally appropriate health guidance
      </p>
    </div>
  );
};

export default FaithMultiSelect;
