
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { generatePrediabetesAssessment } from '@/services/realTimePrediabetesService';
import { useAIRiskScoreHistory } from './useAIRiskScoreHistory';

export function useRealTimePrediabetesAssessment() {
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
      const result = await generatePrediabetesAssessment(user.id);
      console.log('Prediabetes assessment result:', result);
      
      if (result.success && result.data) {
        setLastAssessment(result.data);
        
        // Parse the risk score from the API response
        let riskScore = 0;
        
        console.log('Raw API response data:', result.data);
        
        // Try multiple fields for risk score
        if (result.data.risk_score && typeof result.data.risk_score === 'number') {
          riskScore = result.data.risk_score;
        } else if (result.data.percentage) {
          if (typeof result.data.percentage === 'string') {
            const cleanPercentage = result.data.percentage.replace('%', '').trim();
            riskScore = parseFloat(cleanPercentage) || 0;
          } else if (typeof result.data.percentage === 'number') {
            riskScore = result.data.percentage;
          }
        } else if (result.data.score) {
          riskScore = parseFloat(result.data.score) || 0;
        }
        
        console.log('Parsed prediabetes risk score:', riskScore);
        
        // Map risk level from the API response
        let riskLevel: 'low' | 'moderate' | 'high' | 'very_high' = 'moderate';
        
        // Check multiple fields for risk level
        const riskFields = [result.data.risk, result.data.risk_level, result.data.riskLevel];
        
        for (const riskField of riskFields) {
          if (riskField && typeof riskField === 'string') {
            const riskText = riskField.toLowerCase();
            if (riskText.includes('low') && !riskText.includes('very')) {
              riskLevel = 'low';
              break;
            } else if (riskText.includes('moderate')) {
              riskLevel = 'moderate';
              break;
            } else if (riskText.includes('high') && !riskText.includes('very')) {
              riskLevel = 'high';
              break;
            } else if (riskText.includes('very') && riskText.includes('high')) {
              riskLevel = 'very_high';
              break;
            }
          }
        }
        
        console.log('Parsed prediabetes risk level:', riskLevel);
        
        // Extract recommendations from the API response
        const recommendations = [];
        
        // Handle direct recommendations array
        if (result.data.recommendations && Array.isArray(result.data.recommendations)) {
          recommendations.push(...result.data.recommendations.filter(rec => rec && rec.trim().length > 0));
        }
        
        // Extract individual recommendation fields from API response
        const recommendationFields = [
          { key: 'nutrition', label: 'Nutrition' },
          { key: 'activity', label: 'Physical Activity' },
          { key: 'treatment_goal', label: 'Treatment Goal' },
          { key: 'educate', label: 'Education' },
          { key: 'lab_investigation', label: 'Lab Investigation' },
          { key: 'tests_followup', label: 'Follow-up' },
          { key: 'referral_to_consultant', label: 'Referral' }
        ];
        
        for (const field of recommendationFields) {
          if (result.data[field.key] && result.data[field.key].trim().length > 0) {
            recommendations.push(`${field.label}: ${result.data[field.key]}`);
          }
        }
        
        console.log('Parsed prediabetes recommendations:', recommendations);
        
        // Get current date and time in ISO format
        const currentDateTime = new Date();
        const currentDateISO = currentDateTime.toISOString();
        console.log('Setting assessment_date to current date/time:', currentDateISO);
        
        // Always save the assessment with current date/time
        const savedScore = await addScore({
          disease_type: 'prediabetes',
          risk_score: riskScore,
          confidence_score: result.data.confidence_score || 90,
          risk_level: riskLevel,
          recommendations: recommendations,
          assessment_date: currentDateISO // Force current date/time
        });
        
        if (savedScore) {
          console.log('Prediabetes assessment saved to ai_risk_score_history with current date:', savedScore);
          
          toast({
            title: "Prediabetes Assessment Generated",
            description: `Risk Score: ${riskScore}% (${riskLevel} risk) - Saved with today's date`,
            variant: "default"
          });
        } else {
          console.error('Failed to save Prediabetes assessment to database');
          toast({
            title: "Assessment Generated (Warning)",
            description: `Risk Score: ${riskScore}% but failed to save to database`,
            variant: "destructive"
          });
        }
        
        return result.data;
      } else {
        throw new Error(result.error || 'Failed to generate assessment');
      }
    } catch (error) {
      console.error('Error generating prediabetes assessment:', error);
      
      let errorMessage = "Failed to generate prediabetes assessment";
      
      if (error instanceof Error) {
        if (error.message.includes('Network error') || error.message.includes('CORS')) {
          errorMessage = "Unable to connect to the Prediabetes API. Please check your network connection and API configuration.";
        } else if (error.message.includes('not properly configured')) {
          errorMessage = "Prediabetes API is not properly configured. Please check the settings.";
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

  const testConnection = async () => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive"
      });
      return false;
    }

    try {
      const result = await generatePrediabetesAssessment(user.id);
      
      if (result.success) {
        toast({
          title: "Connection Successful",
          description: "Prediabetes API connection is working properly",
          variant: "default"
        });
        return true;
      } else {
        let errorMessage = result.error || "Could not connect to Prediabetes API";
        
        if (errorMessage.includes('Network error') || errorMessage.includes('CORS')) {
          errorMessage = "Connection failed due to network or CORS issues. Please verify the API endpoint and configuration.";
        }
        
        toast({
          title: "Connection Failed",
          description: errorMessage,
          variant: "destructive"
        });
        return false;
      }
    } catch (error) {
      console.error('Error testing prediabetes connection:', error);
      toast({
        title: "Connection Failed",
        description: "Error connecting to Prediabetes API. Please check your configuration and try again.",
        variant: "destructive"
      });
      return false;
    }
  };

  return {
    generateAssessment,
    testConnection,
    isGenerating,
    lastAssessment
  };
}
