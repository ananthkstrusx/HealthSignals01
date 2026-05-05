
import React from 'react';
import { FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { UseFormReturn } from 'react-hook-form';

interface NumberFieldProps {
  form: UseFormReturn<any>;
  label: string;
  min?: number;
  max?: number;
  description?: string;
  isSubmitting?: boolean;
}

const NumberField: React.FC<NumberFieldProps> = ({
  form,
  label,
  min,
  max,
  description,
  isSubmitting = false
}) => {
  return (
    <FormField
      control={form.control}
      name="value_scale"
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input 
              type="number"
              min={min}
              max={max}
              placeholder={`Enter ${label.toLowerCase()}`}
              disabled={isSubmitting}
              value={field.value || ''}
              onChange={(e) => field.onChange(Number(e.target.value))}
            />
          </FormControl>
          {description && (
            <FormDescription>{description}</FormDescription>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default NumberField;
