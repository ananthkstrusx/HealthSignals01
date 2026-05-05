
import React from 'react';
import { FormField, FormItem, FormLabel, FormControl, FormDescription } from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import { UseFormReturn } from 'react-hook-form';

interface Option {
  value: string;
  label: string;
}

interface MultiselectFieldProps {
  form: UseFormReturn<any>;
  label: string;
  options: Option[];
  description?: string;
}

const MultiselectField: React.FC<MultiselectFieldProps> = ({ 
  form, 
  label, 
  options,
  description 
}) => {
  return (
    <FormField
      control={form.control}
      name="multiselect_values"
      render={() => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <div className="flex flex-wrap gap-2 p-4 border rounded-md">
            {options.map((option) => (
              <FormField
                key={option.value}
                control={form.control}
                name="multiselect_values"
                render={({ field }) => {
                  return (
                    <FormItem key={option.value} className="flex flex-row items-start space-x-2 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value?.includes(option.value)}
                          onCheckedChange={(checked) => {
                            const currentValues = [...(field.value || [])];
                            if (checked) {
                              field.onChange([...currentValues, option.value]);
                            } else {
                              field.onChange(currentValues.filter(value => value !== option.value));
                            }
                          }}
                        />
                      </FormControl>
                      <FormLabel className="text-sm font-normal cursor-pointer">
                        {option.label}
                      </FormLabel>
                    </FormItem>
                  );
                }}
              />
            ))}
          </div>
          {description && (
            <FormDescription>{description}</FormDescription>
          )}
        </FormItem>
      )}
    />
  );
};

export default MultiselectField;
