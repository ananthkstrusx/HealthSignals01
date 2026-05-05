
import React from "react";
import { FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Control } from "react-hook-form";
import { Info } from "lucide-react";

interface DermatologyFormFieldsProps {
  control: Control<any>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isLoading: boolean;
  preview: string | null;
}

export function DermatologyFormFields({ 
  control, 
  handleFileChange, 
  isLoading, 
  preview 
}: DermatologyFormFieldsProps) {
  return (
    <>
      {/* Forecura Skin AI Notice */}
      <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
        <div className="flex items-center gap-2 text-blue-900">
          <Info className="w-5 h-5" />
          <span className="font-semibold">Forecura Skin AI - Clinical Grade Analysis</span>
        </div>
        <p className="text-sm text-blue-700 mt-2">
          Advanced multi-modal dermatology AI powered by SkinGPT, ISIC2020, and Fitzpatrick17k datasets. 
          Includes bias-corrected analysis across all skin tones, explainable AI with Grad-CAM visualization, 
          and comprehensive differential diagnosis with clinical reasoning.
        </p>
      </div>

      <FormField
        control={control}
        name="imageFile"
        render={({ field: { onChange, value, ...rest } }) => (
          <FormItem>
            <FormLabel>Upload Skin Image</FormLabel>
            <FormControl>
              <Input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={isLoading}
                className="w-full"
                {...rest}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      
      <FormField
        control={control}
        name="bodyLocation"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Body Location</FormLabel>
            <Select 
              onValueChange={field.onChange} 
              defaultValue={field.value}
              disabled={isLoading}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select body location" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="face">Face</SelectItem>
                <SelectItem value="arms">Arms</SelectItem>
                <SelectItem value="legs">Legs</SelectItem>
                <SelectItem value="torso">Torso</SelectItem>
                <SelectItem value="back">Back</SelectItem>
                <SelectItem value="scalp">Scalp</SelectItem>
                <SelectItem value="hands">Hands</SelectItem>
                <SelectItem value="feet">Feet</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      
      <FormField
        control={control}
        name="notes"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Additional Notes (optional)</FormLabel>
            <FormControl>
              <Textarea 
                placeholder="Describe any symptoms, duration, or changes you've noticed" 
                {...field} 
                disabled={isLoading}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      
      {/* Patient Demographics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={control}
          name="patientAge"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Age</FormLabel>
              <FormControl>
                <Input 
                  type="number" 
                  placeholder="Patient age" 
                  {...field}
                  disabled={isLoading}
                  min="0"
                  max="120"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={control}
          name="patientGender"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Gender</FormLabel>
              <Select 
                onValueChange={field.onChange} 
                defaultValue={field.value}
                disabled={isLoading}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                  <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Fitzpatrick Skin Type */}
      <FormField
        control={control}
        name="fitzpatrickType"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Fitzpatrick Skin Type</FormLabel>
            <Select 
              onValueChange={field.onChange} 
              defaultValue={field.value}
              disabled={isLoading}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select skin type" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="I">Type I - Always burns, never tans (pale white)</SelectItem>
                <SelectItem value="II">Type II - Usually burns, tans minimally (white)</SelectItem>
                <SelectItem value="III">Type III - Sometimes burns, tans gradually (light brown)</SelectItem>
                <SelectItem value="IV">Type IV - Burns minimally, tans easily (moderate brown)</SelectItem>
                <SelectItem value="V">Type V - Rarely burns, tans profusely (dark brown)</SelectItem>
                <SelectItem value="VI">Type VI - Never burns (deeply pigmented)</SelectItem>
              </SelectContent>
            </Select>
            <FormDescription className="text-xs">
              Required for bias-corrected analysis across all skin tones
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Symptoms */}
      <FormField
        control={control}
        name="symptoms"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Symptoms</FormLabel>
            <FormControl>
              <Textarea 
                placeholder="e.g., itching, pain, burning, scaling, changes in color or size..." 
                {...field} 
                disabled={isLoading}
                rows={3}
              />
            </FormControl>
            <FormDescription className="text-xs">
              Describe any symptoms, duration, or changes you've noticed
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Allergies */}
      <FormField
        control={control}
        name="knownAllergies"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Known Allergies (optional)</FormLabel>
            <FormControl>
              <Textarea 
                placeholder="e.g., medications, foods, cosmetics, environmental allergens..." 
                {...field} 
                disabled={isLoading}
                rows={2}
              />
            </FormControl>
            <FormDescription className="text-xs">
              Help us identify potential allergic reactions
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
      
      <FormField
        control={control}
        name="aiModel"
        render={({ field }) => (
          <FormItem>
            <FormLabel>AI Analysis Model</FormLabel>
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
                <SelectItem value="SkinGPT">SkinGPT + EfficientNet-L2 (Recommended)</SelectItem>
                <SelectItem value="DermEngine">DermEngine (Clinical Grade)</SelectItem>
                <SelectItem value="MedCLIP">MedCLIP Multimodal Fusion</SelectItem>
                <SelectItem value="ViT-Dermatology">Vision Transformer (ViT-H)</SelectItem>
              </SelectContent>
            </Select>
            <FormDescription className="text-xs">
              SkinGPT provides comprehensive analysis with explainability
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
