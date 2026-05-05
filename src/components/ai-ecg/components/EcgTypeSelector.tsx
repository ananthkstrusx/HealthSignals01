
import React from 'react';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UseFormReturn } from 'react-hook-form';

interface EcgTypeSelectorProps {
  form: UseFormReturn<any>;
  isLoading: boolean;
  onEcgTypeChange: (value: "1-lead" | "12-lead") => void;
}

export function EcgTypeSelector({ form, isLoading, onEcgTypeChange }: EcgTypeSelectorProps) {
  return (
    <FormField
      control={form.control}
      name="ecgType"
      render={({ field }) => (
        <FormItem>
          <FormLabel>ECG Type</FormLabel>
          <Select 
            onValueChange={(value) => onEcgTypeChange(value as "1-lead" | "12-lead")} 
            defaultValue={field.value}
            disabled={isLoading}
          >
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder="Select ECG type" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value="1-lead">1-Lead ECG</SelectItem>
              <SelectItem value="12-lead">12-Lead ECG</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
