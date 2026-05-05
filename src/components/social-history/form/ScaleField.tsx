
import React from 'react';
import { FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage } from '@/components/ui/form';
import { Slider } from '@/components/ui/slider';
import { UseFormReturn } from 'react-hook-form';

interface ScaleFieldProps {
  form: UseFormReturn<any>;
  label: string;
  min?: number;
  max?: number;
  description?: string;
  isSubmitting?: boolean;
}

const ScaleField: React.FC<ScaleFieldProps> = ({
  form,
  label,
  min = 1,
  max = 10,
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
          <div className="pt-6">
            <FormControl>
              <Slider
                min={min}
                max={max}
                step={1}
                defaultValue={[field.value || min]}
                onValueChange={(vals) => field.onChange(vals[0])}
                disabled={isSubmitting}
              />
            </FormControl>
            <div className="flex justify-between mt-2">
              <span className="text-sm">{min}</span>
              <span className="text-sm font-medium">
                Selected: {field.value || min}
              </span>
              <span className="text-sm">{max}</span>
            </div>
          </div>
          {description && (
            <FormDescription>{description}</FormDescription>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default ScaleField;
