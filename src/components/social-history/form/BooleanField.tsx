
import React from 'react';
import { FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage } from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import { UseFormReturn } from 'react-hook-form';

interface BooleanFieldProps {
  form: UseFormReturn<any>;
  label: string;
  description?: string;
  isSubmitting?: boolean;
}

// This component MUST be used within a Form context
const BooleanField: React.FC<BooleanFieldProps> = ({
  form,
  label,
  description,
  isSubmitting = false
}) => {
  return (
    <FormField
      control={form.control}
      name="value_boolean"
      render={({ field }) => (
        <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md">
          <FormControl>
            <Checkbox
              checked={field.value}
              onCheckedChange={field.onChange}
              disabled={isSubmitting}
            />
          </FormControl>
          <div className="space-y-1 leading-none">
            <FormLabel>{label}</FormLabel>
            {description && (
              <FormDescription>{description}</FormDescription>
            )}
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );
};

export default BooleanField;
