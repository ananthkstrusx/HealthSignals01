
import React, { useState } from "react";
import { Form } from "@/components/ui/form";
import { Card, CardContent } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAiDermatology } from "@/hooks/useAiDermatology";
import { ImagePreview } from "./ImagePreview";
import { ImageAnnotationViewer } from "./ImageAnnotationViewer";
import { DermatologyFormFields } from "./DermatologyFormFields";
import { Progress } from "@/components/ui/progress";

const formSchema = z.object({
  imageFile: z.instanceof(File, { message: "Please select an image file" }),
  bodyLocation: z.string().min(2, { message: "Please specify the body location" }),
  aiModel: z.string().default("SkinGPT"),
  patientAge: z.string().optional(),
  patientGender: z.string().optional(),
  fitzpatrickType: z.string().optional(),
  symptoms: z.string().optional(),
  knownAllergies: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface DermatologyUploadFormProps {
  preSelectedBodyLocation?: string;
  onAnalysisComplete?: (analysis: any) => void;
}

export function DermatologyUploadForm({ 
  preSelectedBodyLocation, 
  onAnalysisComplete 
}: DermatologyUploadFormProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [showAnnotationView, setShowAnnotationView] = useState(false);
  const { 
    handleSkinImageUpload, 
    handleSkinImageAnalysis, 
    uploading, 
    analyzing,
    analysisProgress,
    analysisStatus 
  } = useAiDermatology();
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      bodyLocation: preSelectedBodyLocation || "",
      aiModel: "SkinGPT",
      patientAge: "",
      patientGender: "",
      fitzpatrickType: "",
      symptoms: "",
      knownAllergies: "",
    },
  });
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      form.setValue("imageFile", file);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
        setShowAnnotationView(true); // Show annotation view when image is selected
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    const data = form.getValues();
    try {
      // First upload for storage (to save the image)
      const storageUrl = await handleSkinImageUpload(data.imageFile);
      
      // Use the preview (data URL) for on-device analysis - better quality than fetching from storage
      if (storageUrl && preview) {
        const analysis = await handleSkinImageAnalysis(
          preview, // Use data URL for on-device ML analysis
          data.bodyLocation,
          data.aiModel,
          {
            patientAge: data.patientAge,
            patientGender: data.patientGender,
            fitzpatrickType: data.fitzpatrickType,
            symptoms: data.symptoms,
            knownAllergies: data.knownAllergies,
          },
          storageUrl // Pass storage URL for database record
        );
        if (analysis && onAnalysisComplete) {
          onAnalysisComplete(analysis);
        }
      }
    } catch (error) {
      console.error('Analysis failed:', error);
    }
  };

  const handleBackToUpload = () => {
    setShowAnnotationView(false);
    setPreview(null);
    form.reset({
      bodyLocation: preSelectedBodyLocation || "",
      aiModel: "SkinGPT",
      patientAge: "",
      patientGender: "",
      fitzpatrickType: "",
      symptoms: "",
      knownAllergies: "",
    });
  };
  
  const isLoading = uploading || analyzing;

  // Show annotation view when image is selected
  if (showAnnotationView && preview) {
    return (
      <div className="space-y-4">
        <ImageAnnotationViewer
          imageUrl={preview}
          onAnalyze={handleAnalyze}
          onBack={handleBackToUpload}
          isAnalyzing={isLoading}
        />
        {analyzing && (
          <Card className="p-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{analysisStatus}</span>
                <span className="font-medium">{analysisProgress}%</span>
              </div>
              <Progress value={analysisProgress} className="h-2" />
              <p className="text-xs text-muted-foreground">
                AI analysis runs entirely on your device for privacy.
              </p>
            </div>
          </Card>
        )}
      </div>
    );
  }
  
  return (
    <Card>
      <CardContent className="pt-6">
        <Form {...form}>
          <form className="space-y-6">
            <DermatologyFormFields 
              control={form.control} 
              handleFileChange={handleFileChange} 
              isLoading={isLoading}
              preview={preview}
            />
            
            <ImagePreview previewUrl={preview} />
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
