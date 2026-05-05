import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRestrictedFeatureAccess } from '@/hooks/useRestrictedFeatureAccess';
import { 
  CorrelationWeightedEnsembleService, 
  type AIModuleScore, 
  type CorrelationWeightedResult 
} from '@/services/ai-wellbeing/correlationWeightedEnsemble';

export const useCorrelationWeightedWellbeing = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isCalculating, setIsCalculating] = useState(false);
  const [latestScore, setLatestScore] = useState<CorrelationWeightedResult | null>(null);
  const { hasRestrictedAccess } = useRestrictedFeatureAccess();

  const isAuthorizedForProprietary = hasRestrictedAccess;

  const calculateScore = useCallback(async (
    aiModules: Record<string, AIModuleScore>,
    clinicalData?: Record<string, any>
  ): Promise<CorrelationWeightedResult | null> => {
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please log in to calculate your wellbeing score",
        variant: "destructive"
      });
      return null;
    }

    setIsCalculating(true);
    try {
      const result = await CorrelationWeightedEnsembleService.calculateAIWellbeingScore(
        user.id,
        aiModules,
        clinicalData
      );

      setLatestScore(result);
      
      toast({
        title: "AI Wellbeing Score Calculated",
        description: `Your correlation-weighted score is ${result.overall_score}/100`,
      });

      return result;
    } catch (error) {
      console.error('Score calculation error:', error);
      toast({
        title: "Calculation Failed",
        description: error instanceof Error ? error.message : "Unable to calculate wellbeing score",
        variant: "destructive"
      });
      return null;
    } finally {
      setIsCalculating(false);
    }
  }, [user?.id, toast]);

  const fetchCorrelationCoefficients = useCallback(async () => {
    if (!isAuthorizedForProprietary) {
      toast({
        title: "Access Restricted",
        description: "Correlation coefficients access is restricted to authorized personnel",
        variant: "destructive"
      });
      return null;
    }

    try {
      return await CorrelationWeightedEnsembleService.fetchCorrelationCoefficients();
    } catch (error) {
      console.error('Error fetching correlation coefficients:', error);
      toast({
        title: "Access Error",
        description: "Failed to fetch correlation coefficients",
        variant: "destructive"
      });
      return null;
    }
  }, [isAuthorizedForProprietary, toast]);

  const updateCorrelationCoefficient = useCallback(async (
    moduleName: string,
    newCorrelation: number,
    validationStudies?: Record<string, any>
  ): Promise<boolean> => {
    if (!isAuthorizedForProprietary) {
      toast({
        title: "Access Denied",
        description: "Only authorized personnel can modify correlation coefficients",
        variant: "destructive"
      });
      return false;
    }

    try {
      await CorrelationWeightedEnsembleService.updateCorrelationCoefficient(
        moduleName,
        newCorrelation,
        validationStudies
      );
      
      toast({
        title: "Coefficient Updated",
        description: `Correlation coefficient for ${moduleName} updated successfully`,
      });
      
      return true;
    } catch (error) {
      console.error('Error updating correlation coefficient:', error);
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update coefficient",
        variant: "destructive"
      });
      return false;
    }
  }, [isAuthorizedForProprietary, toast]);

  const getLatestExecution = useCallback(async () => {
    if (!user?.id) return null;
    
    try {
      return await CorrelationWeightedEnsembleService.getLatestExecution(user.id);
    } catch (error) {
      console.error('Error fetching latest execution:', error);
      return null;
    }
  }, [user?.id]);

  return {
    calculateScore,
    fetchCorrelationCoefficients,
    updateCorrelationCoefficient,
    getLatestExecution,
    isCalculating,
    latestScore,
    isAuthorizedForProprietary,
    // Utility functions
    normalizeScore: CorrelationWeightedEnsembleService.normalizeScore,
    getRiskLevel: CorrelationWeightedEnsembleService.getRiskLevel,
    getScoreCategory: CorrelationWeightedEnsembleService.getScoreCategory,
    generatePatientExplanation: CorrelationWeightedEnsembleService.generatePatientExplanation
  };
};