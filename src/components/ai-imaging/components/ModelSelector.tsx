
import React from "react";
import { UseFormReturn } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormValues } from "./FormSchema";

interface ModelSelectorProps {
  form: UseFormReturn<FormValues>;
  isLoading: boolean;
}

export function ModelSelector({ form, isLoading }: ModelSelectorProps) {
  const imageType = form.watch("imageType");
  
  const getModelsForImageType = (type: string) => {
    const medgemmaModels = [
      { value: 'Medgemma-7B', name: 'Medgemma-7B', description: 'Google Medgemma specialized medical AI for comprehensive medical image analysis' },
      { value: 'Medgemma-2B', name: 'Medgemma-2B', description: 'Google Medgemma lightweight medical AI for fast medical image analysis' },
    ];

    const universalModels = [
      { value: 'Gemini Vision', name: 'Gemini Vision', description: 'Google Gemini Vision AI for comprehensive medical image analysis' },
      { value: 'MedViT', name: 'MedViT', description: 'Medical Vision Transformer for general medical image analysis' },
      { value: 'MedSAM', name: 'MedSAM', description: 'Segment Anything Model adapted for medical imaging' },
      { value: 'MONAI', name: 'MONAI', description: 'Universal medical imaging framework using vision transformer' },
      { value: 'nnU-Net', name: 'nnU-Net', description: 'Universal medical image segmentation using distilled vision transformer' },
      { value: 'Clara/TAO', name: 'Clara/TAO', description: 'NVIDIA comprehensive medical imaging using ResNet' }
    ];

    switch (type) {
      case 'x-ray':
        return [
          ...medgemmaModels,
          { value: 'CheXNet', name: 'CheXNet', description: 'Chest X-ray pathology detection using vision transformer architecture' },
          { value: 'COVID-Net', name: 'COVID-Net', description: 'COVID-19 detection in chest imaging using distilled vision transformer' },
          { value: 'TorchXRayVision', name: 'TorchXRayVision', description: 'General purpose X-ray analysis using vision transformer' },
          ...universalModels
        ];
      case 'mri':
        return [
          ...medgemmaModels,
          { value: 'DeepMedic', name: 'DeepMedic', description: 'MRI brain lesion analysis using ResNet architecture' },
          { value: 'FastSurfer', name: 'FastSurfer', description: 'Brain MRI cortical parcellation (requires specialized setup)' },
          ...universalModels
        ];
      case 'ct':
        return [
          ...medgemmaModels,
          { value: 'COVID-Net', name: 'COVID-Net', description: 'COVID-19 detection in CT scans using distilled vision transformer' },
          ...universalModels
        ];
      case 'ultrasound':
        return [
          ...medgemmaModels,
          { value: 'SonoNet', name: 'SonoNet', description: 'Ultrasound image analysis using vision transformer' },
          ...universalModels
        ];
      case 'other':
        return [
          ...medgemmaModels,
          { value: 'HistoQC', name: 'HistoQC', description: 'Histopathology quality control using ResNet' },
          ...universalModels
        ];
      default:
        return [
          ...medgemmaModels,
          ...universalModels
        ];
    }
  };

  const availableModels = getModelsForImageType(imageType);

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
              {availableModels.map((model) => (
                <SelectItem key={model.value} value={model.value}>
                  <div className="flex flex-col">
                    <span className="font-medium">{model.name}</span>
                    <span className="text-xs text-gray-500">{model.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
