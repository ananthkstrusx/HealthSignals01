
import React from 'react';
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';

export interface DateFieldProps {
  label: string;
  name?: string;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  control?: any;
}

const DateField: React.FC<DateFieldProps> = ({
  label,
  name,
  value,
  onChange,
  disabled = false,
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
              <Input 
                type="date"
                disabled={disabled}
                {...field}
                value={field.value || ""}
              />
            </FormControl>
          </FormItem>
        )}
      />
    );
  }
  
  // If used as controlled component - DO NOT use FormLabel here as it's not in a Form context
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (onChange) {
      onChange(e.target.value);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <Input
        type="date"
        value={value || ""}
        onChange={handleChange}
        disabled={disabled}
      />
    </div>
  );
};

export default DateField;
