
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { callGenericAIApi } from '@/services/genericAiApiService';
import { supabase } from '@/integrations/supabase/client';
import { useAIRiskScoreHistory } from './useAIRiskScoreHistory';

interface LiverRiskPayload {
  age: number;
  gender: string;
  height: number;
  weight: number;
  bmi: number;
  diabetes_mellitus: boolean;
  dyslipidemia: boolean;
  hypertension: boolean;
  fatty_liver_disease: boolean;
  liver_disease_history: boolean;
  alcohol_consumption: string;
  alt: number;
  ast: number;
  alkaline_phosphatase: number;
  total_bilirubin: number;
  albumin: number;
  total_protein: number;
  total_cholesterol: number;
  ldl_cholesterol: number;
  platelet_count: number;
}

export function useRealTimeLiverAssessment() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { addScore } = useAIRiskScoreHistory();
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastAssessment, setLastAssessment] = useState<any>(null);

  const generateAssessment = async () => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    try {
      // SECURITY FIX: Only select non-sensitive columns
      const { data: settings, error: settingsError } = await supabase
        .from('disease_progression_settings')
        .select('liver')
        .eq('user_id', user.id)
        .single();

      if (settingsError || !settings) {
        throw new Error('Failed to load disease progression settings');
      }

      // Parse Liver settings from JSON
      const liverSettings = settings.liver as any;
      if (!liverSettings?.enabled || !liverSettings?.apiUrl) {
        throw new Error('Liver API is not properly configured');
      }

      // Get user profile and health data
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      const { data: bodyMeasurements } = await supabase
        .from('body_measurements')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const { data: bloodWork } = await supabase
        .from('blood_work')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const { data: comorbidities } = await supabase
        .from('comorbidities')
        .select('*')
        .eq('user_id', user.id);

      const { data: socialHistory } = await supabase
        .from('social_history')
        .select('*')
        .eq('user_id', user.id);

      // Get laboratory results for liver-specific tests
      const { data: labTests } = await supabase
        .from('laboratory_tests')
        .select('*');
        
      const { data: labResults } = await supabase
        .from('laboratory_results')
        .select(`
          *,
          test:test_id(*)
        `)
        .eq('user_id', user.id)
        .order('test_date', { ascending: false });

      // Helper function to find lab result by test name
      const findLabResult = (testNames: string[]) => {
        for (const testName of testNames) {
          const test = labTests?.find(t => 
            testNames.some(name => 
              t.name.toLowerCase().includes(name.toLowerCase()) ||
              name.toLowerCase().includes(t.name.toLowerCase())
            )
          );
          if (test) {
            const result = labResults?.find(r => r.test_id === test.id);
            if (result) return result;
          }
        }
        return null;
      };

      // Get lab values
      const altResult = findLabResult(['ALT', 'Alanine Aminotransferase']);
      const astResult = findLabResult(['AST', 'Aspartate Aminotransferase']);
      const alpResult = findLabResult(['Alkaline Phosphatase', 'ALP']);
      const bilirubinResult = findLabResult(['Bilirubin - Total', 'Total Bilirubin']);
      const albuminResult = findLabResult(['Albumin']);
      const proteinResult = findLabResult(['Total Protein']);
      const cholesterolResult = findLabResult(['Total Cholesterol', 'Cholesterol']);
      const ldlResult = findLabResult(['LDL', 'LDL Cholesterol']);
      const plateletResult = findLabResult(['Platelets', 'Platelet Count']);

      // Prepare payload
      const age = profile?.age || new Date().getFullYear() - new Date(profile?.date_of_birth).getFullYear();
      const weight = bodyMeasurements?.[0]?.weight || profile?.weight || 70;
      const height = bodyMeasurements?.[0]?.height || profile?.height || 170;
      const bmi = bodyMeasurements?.[0]?.bmi || profile?.bmi || (weight / ((height/100) ** 2));

      const payload: LiverRiskPayload = {
        age,
        gender: profile?.gender || 'male',
        height,
        weight,
        bmi,
        diabetes_mellitus: comorbidities?.some(c => c.name.toLowerCase().includes('diabetes')) || false,
        dyslipidemia: comorbidities?.some(c => c.name.toLowerCase().includes('dyslipidemia') || c.name.toLowerCase().includes('cholesterol')) || false,
        hypertension: comorbidities?.some(c => c.name.toLowerCase().includes('hypertension')) || false,
        fatty_liver_disease: comorbidities?.some(c => c.name.toLowerCase().includes('fatty liver')) || false,
        liver_disease_history: comorbidities?.some(c => c.name.toLowerCase().includes('liver')) || false,
        alcohol_consumption: socialHistory?.find(h => h.category === 'substance_use' && h.subcategory === 'alcohol')?.details || 'moderate',
        alt: altResult?.numeric_value || 35,
        ast: astResult?.numeric_value || 32,
        alkaline_phosphatase: alpResult?.numeric_value || 85,
        total_bilirubin: bilirubinResult?.numeric_value || 1.0,
        albumin: albuminResult?.numeric_value || 4.0,
        total_protein: proteinResult?.numeric_value || 7.0,
        total_cholesterol: cholesterolResult?.numeric_value || bloodWork?.[0]?.total_cholesterol || 200,
        ldl_cholesterol: ldlResult?.numeric_value || bloodWork?.[0]?.ldl || 120,
        platelet_count: plateletResult?.numeric_value || 250
      };

      console.log('Liver assessment payload:', payload);

      // SECURITY FIX: No credentials passed — edge function reads them server-side
      const result = await callGenericAIApi(
        user.id,
        'liver',
        payload
      );
      
      if (result.success) {
        setLastAssessment(result.data);
        
        // Determine risk level
        const riskScore = result.data.risk_score || result.data.predicted_score * 100 || 0;
        const riskLevel = riskScore >= 75 ? 'very_high' :
                         riskScore >= 60 ? 'high' :
                         riskScore >= 40 ? 'moderate' : 'low';
        
        // Extract recommendations
        const recommendations = [];
        if (result.data.educate_on) recommendations.push(`Education: ${result.data.educate_on}`);
        if (result.data.treatment_goals) recommendations.push(`Treatment: ${result.data.treatment_goals}`);
        if (result.data.referral_to_consultant) recommendations.push(`Referral: ${result.data.referral_to_consultant}`);
        if (result.data.nutrition) recommendations.push(`Nutrition: ${result.data.nutrition}`);
        if (result.data.activity) recommendations.push(`Activity: ${result.data.activity}`);

        // Save to ai_risk_score_history table
        const savedScore = await addScore({
          disease_type: 'liver',
          risk_score: riskScore,
          confidence_score: result.data.confidence_score || 90,
          risk_level: riskLevel,
          recommendations
        });
        
        if (savedScore) {
          console.log('Liver assessment saved to ai_risk_score_history:', savedScore);
          
          toast({
            title: "Liver Assessment Generated",
            description: `Risk Score: ${Math.round(riskScore)}% (${riskLevel} risk) - Saved to database`,
            variant: "default"
          });
        } else {
          console.error('Failed to save Liver assessment to database');
          toast({
            title: "Assessment Generated (Warning)",
            description: `Risk Score: ${Math.round(riskScore)}% but failed to save to database`,
            variant: "destructive"
          });
        }
        
        return result.data;
      } else {
        throw new Error(result.error || 'Failed to generate assessment');
      }
    } catch (error) {
      console.error('Error generating Liver assessment:', error);
      
      let errorMessage = "Failed to generate Liver assessment";
      
      if (error instanceof Error) {
        if (error.message.includes('Network error') || error.message.includes('CORS')) {
          errorMessage = "Unable to connect to the Liver API. Please check your network connection and API configuration.";
        } else if (error.message.includes('not properly configured')) {
          errorMessage = "Liver API is not properly configured. Please check the settings.";
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Assessment Failed",
        description: errorMessage,
        variant: "destructive"
      });
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  return {
    generateAssessment,
    isGenerating,
    lastAssessment
  };
}
