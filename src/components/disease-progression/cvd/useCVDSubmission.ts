
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';  
import { CVDRiskData } from '@/services/cvdDataService';
import { clearExistingCVDRiskScores } from '@/services/diseaseProgression/cvdService';
import { updateDiseaseProgressionSettings } from '@/services/diseaseProgression/baseService';

export function useCVDSubmission(
  persistCVDData: (data: CVDRiskData) => Promise<{success: boolean, message?: string}>,
  userId?: string
) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (cvdData?: CVDRiskData) => {
    if (!userId) {
      console.error('CVD Submit: No user ID provided');
      toast({
        title: "Error",
        description: "User not authenticated.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      console.log('CVD Submit: Starting submission for user:', userId);
      
      // Use provided data or create default CVD risk data object
      const dataToSubmit = cvdData || {
        age: 40,
        gender: 'male',
        height: 170,
        weight: 70,
        bmi: 24.2,
        systolic_bp: 120,
        diastolic_bp: 80,
        heart_rate: 72,
        physical_activity: 'moderate',
        smoking: false,
        chewing_tobacco: false,
        diet: 'balanced',
        alcohol: 'no',
        diabetes_mellitus: false,
        hypertension: false,
        dyslipidemia: false,
        previous_heart_disease: false
      };

      console.log('CVD Submit: Data to submit:', dataToSubmit);

      const result = await persistCVDData(dataToSubmit);
      console.log('CVD Submit: Persist result:', result);
      
      if (result.success) {
        // Enable CVD in disease progression settings after successful data submission
        console.log('CVD Submit: Enabling CVD in disease progression settings');
        const settingsResult = await updateDiseaseProgressionSettings(userId, {
          cvd: {
            enabled: true,
            apiKey: null,
            apiUrl: null,
            oauthPassword: null,
            lastSync: new Date().toISOString()
          }
        });
        
        console.log('CVD Submit: Settings update result:', settingsResult);

        toast({
          title: "Success",
          description: "CVD risk data has been submitted successfully and CVD assessment has been enabled.",
        });
      } else {
        console.error('CVD Submit: Failed to persist data:', result);
        toast({
          title: "Error",
          description: result.message || "Failed to submit CVD risk data.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('CVD Submit: Error during submission:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred while submitting data.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearData = async () => {
    if (!userId) {
      console.error('CVD Clear: No user ID provided');
      toast({
        title: "Error",
        description: "User not authenticated.",
        variant: "destructive",
      });
      return;
    }

    setIsClearing(true);
    try {
      console.log('CVD Clear: Starting data clearing for user:', userId);
      
      const clearResult = await clearExistingCVDRiskScores(userId);
      console.log('CVD Clear: Clear result:', clearResult);
      
      // Disable CVD in disease progression settings after clearing data
      console.log('CVD Clear: Disabling CVD in disease progression settings');
      const settingsResult = await updateDiseaseProgressionSettings(userId, {
        cvd: {
          enabled: false,
          apiKey: null,
          apiUrl: null,
          oauthPassword: null,
          lastSync: undefined
        }
      });
      
      console.log('CVD Clear: Settings update result:', settingsResult);

      toast({
        title: "Success",
        description: "CVD risk data has been cleared successfully and CVD assessment has been disabled.",
      });
    } catch (error) {
      console.error('CVD Clear: Error during clearing:', error);
      toast({
        title: "Error",
        description: "Failed to clear CVD data.",
        variant: "destructive",
      });
    } finally {
      setIsClearing(false);
    }
  };

  return {
    handleSubmit,
    handleClearData,
    isSubmitting,
    isClearing
  };
}
