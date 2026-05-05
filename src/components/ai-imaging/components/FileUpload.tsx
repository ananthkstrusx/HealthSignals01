
import React from "react";
import { UseFormReturn } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { FormValues } from "./FormSchema";

interface FileUploadProps {
  form: UseFormReturn<FormValues>;
  isLoading: boolean;
  preview: string | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function FileUpload({ form, isLoading, preview, onFileChange }: FileUploadProps) {
  return (
    <FormField
      control={form.control}
      name="imageFile"
      render={({ field: { onChange, value, ...rest } }) => (
        <FormItem>
          <FormLabel>Upload Medical Image</FormLabel>
          <FormControl>
            <div className="flex flex-col items-center gap-4">
              <div className="w-full">
                <Input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/bmp,image/tiff"
                  onChange={onFileChange}
                  disabled={isLoading}
                  className="w-full"
                  {...rest}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Supported formats: JPEG, PNG, BMP, TIFF (max 10MB)
                </p>
              </div>
              
              {preview && (
                <div className="relative w-full max-w-xs mx-auto mt-2">
                  <img 
                    src={preview} 
                    alt="Preview" 
                    className="max-h-48 max-w-full mx-auto rounded-md object-contain border border-gray-200"
                  />
                </div>
              )}
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
