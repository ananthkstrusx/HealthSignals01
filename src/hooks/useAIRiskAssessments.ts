
import { useAIRiskScoreHistory } from './useAIRiskScoreHistory';

export function useAIRiskAssessments() {
  const { scoresByDisease, isLoading, refetch } = useAIRiskScoreHistory();

  const refreshAssessments = async () => {
    console.log('Refreshing AI risk assessments...');
    await refetch();
  };

  // Log the current state for debugging
  console.log('AI Risk Assessments - scoresByDisease:', scoresByDisease);
  console.log('AI Risk Assessments - isLoading:', isLoading);

  return {
    scoresByDisease,
    isLoading,
    refreshAssessments
  };
}
