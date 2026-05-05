
import React from 'react';
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface DropdownFieldProps {
  label: string;
  name?: string;
  options: { label: string; value: string }[];
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  required?: boolean;
  control?: any;
}

const DropdownField: React.FC<DropdownFieldProps> = ({
  label,
  name,
  options,
  value,
  onChange,
  disabled = false,
  placeholder = "Select an option",
  required = false,
  control
}) => {
  // If used with React Hook Form
  if (control && name) {
    return (
      <FormField
        control={control}
        name={name}
        render={({ field }) => (
          <FormItem>
            <FormLabel>{label}{required && <span className="text-red-500 ml-1">*</span>}</FormLabel>
            <FormControl>
              <Select 
                disabled={disabled} 
                onValueChange={field.onChange} 
                defaultValue={field.value}
              >
                <SelectTrigger>
                  <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent>
                  {options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormControl>
          </FormItem>
        )}
      />
    );
  }
  
  // If used as controlled component - DO NOT use FormLabel here as it's not in a Form context
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <Select 
        disabled={disabled} 
        onValueChange={onChange} 
        value={value}
      >
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default DropdownField;
