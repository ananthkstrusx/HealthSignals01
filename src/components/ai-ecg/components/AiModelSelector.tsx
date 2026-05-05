
import React from 'react';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UseFormReturn } from 'react-hook-form';

interface AiModelSelectorProps {
  form: UseFormReturn<any>;
  isLoading: boolean;
}

export function AiModelSelector({ form, isLoading }: AiModelSelectorProps) {
  return (
    <FormField
      control={form.control}
      name="aiModel"
      render={({ field }) => (
        <FormItem>
          <FormLabel>AI Model</FormLabel>
          <Select 
            onValueChange={field.onChange} 
            defaultValue={field.value}
            disabled={isLoading}
          >
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder="Select AI model" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value="ECG-DL">ECG-DL (MIT-BIH Trained) - Recommended</SelectItem>
              <SelectItem value="DeepECG">DeepECG (Advanced Clinical)</SelectItem>
              <SelectItem value="CardioNet">CardioNet (Research Grade)</SelectItem>
              <SelectItem value="PyTorch-ECG-v4.1">PyTorch ECG v4.1 (Enhanced Pipeline)</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
