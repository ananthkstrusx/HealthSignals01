
import React from "react";
import { UseFormReturn } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormValues } from "./FormSchema";

interface FormFieldsProps {
  form: UseFormReturn<FormValues>;
  isLoading: boolean;
}

export function FormFields({ form, isLoading }: FormFieldsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <FormField
        control={form.control}
        name="imageType"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Image Type</FormLabel>
            <Select 
              onValueChange={field.onChange} 
              defaultValue={field.value}
              disabled={isLoading}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select image type" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="x-ray">X-Ray</SelectItem>
                <SelectItem value="ct">CT Scan</SelectItem>
                <SelectItem value="mri">MRI</SelectItem>
                <SelectItem value="ultrasound">Ultrasound</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      
      <FormField
        control={form.control}
        name="bodyPart"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Body Part</FormLabel>
            <FormControl>
              <Input {...field} placeholder="E.g., Chest, Knee, Abdomen" disabled={isLoading} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
