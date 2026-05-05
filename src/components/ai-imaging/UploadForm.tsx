
import React, { useState } from "react";
import { Form } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent } from "@/components/ui/card";
import { formSchema, FormValues } from "./components/FormSchema";
import { FileUpload } from "./components/FileUpload";
import { FormFields } from "./components/FormFields";
import { ModelSelector } from "./components/ModelSelector";
import { SubmitButton } from "./components/SubmitButton";

interface UploadFormProps {
  onSubmit: (data: FormValues) => Promise<void>;
  isLoading: boolean;
}

export function UploadForm({ onSubmit, isLoading }: UploadFormProps) {
  const [preview, setPreview] = useState<string | null>(null);
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      aiModel: "TorchXRayVision",
    },
  });
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp', 'image/tiff'];
      if (!validTypes.includes(file.type)) {
        form.setError('imageFile', { 
          message: 'Please select a valid image file (JPEG, PNG, BMP, or TIFF)' 
        });
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        form.setError('imageFile', { 
          message: 'File size must be less than 10MB' 
        });
        return;
      }

      // Clear any previous errors
      form.clearErrors('imageFile');
      
      // Set the file in the form
      form.setValue("imageFile", file);
      
      // Create a preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };
  
  return (
    <Card>
      <CardContent className="pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FileUpload 
              form={form} 
              isLoading={isLoading} 
              preview={preview} 
              onFileChange={handleFileChange} 
            />
            
            <FormFields form={form} isLoading={isLoading} />
            
            <ModelSelector form={form} isLoading={isLoading} />
            
            <SubmitButton isLoading={isLoading} />
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
