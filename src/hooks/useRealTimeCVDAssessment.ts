
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useAIRiskScoreHistory } from './useAIRiskScoreHistory';
import { prepareCVDPayload } from './cvd-assessment/prepareCVDPayload';
import { parseCVDResponse } from './cvd-assessment/parseCVDResponse';
import { callCVDApi } from './cvd-assessment/callCVDApi';

export function useRealTimeCVDAssessment() {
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
      // Prepare payload from user data
      const payload = await prepareCVDPayload(user.id);
      console.log('CVD Assessment Payload:', payload);

      // Call CVD API
      const result = await callCVDApi(user.id, payload);
      
      if (result.success && result.data) {
        console.log('CVD API Raw Response:', result.data);
        
        // Parse the API response
        const assessmentResult = parseCVDResponse(result.data);
        
        if (assessmentResult) {
          console.log('Final CVD Assessment Result:', assessmentResult);
          setLastAssessment(assessmentResult);
          
          // Save to ai_risk_score_history table
          const savedScore = await addScore({
            disease_type: 'cvd',
            risk_score: assessmentResult.risk_score,
            confidence_score: assessmentResult.confidence_score,
            risk_level: assessmentResult.risk_level,
            recommendations: assessmentResult.recommendations
          });
          
          if (savedScore) {
            console.log('CVD assessment saved to ai_risk_score_history:', savedScore);
            
            toast({
              title: "CVD Assessment Generated",
              description: `Risk Score: ${assessmentResult.risk_score}% (${assessmentResult.risk_level.replace('_', ' ')}) - Saved to database`,
              variant: "default"
            });
          } else {
            console.error('Failed to save CVD assessment to database');
            toast({
              title: "Assessment Generated (Warning)",
              description: `Risk Score: ${assessmentResult.risk_score}% but failed to save to database`,
              variant: "destructive"
            });
          }

          return assessmentResult;
        } else {
          throw new Error('Failed to parse CVD assessment data - check console for details');
        }
      } else {
        throw new Error(result.error || 'Failed to generate assessment');
      }
    } catch (error) {
      console.error('Error generating CVD assessment:', error);
      
      let errorMessage = "Failed to generate CVD assessment";
      
      if (error instanceof Error) {
        if (error.message.includes('not properly configured')) {
          errorMessage = "CVD API is not properly configured. Please check the settings.";
        } else if (error.message.includes('check console')) {
          errorMessage = "API response parsing failed. Please check the console logs for details.";
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "CVD Assessment Failed",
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
