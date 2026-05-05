import { useState } from 'react';
import { reportGenerationService, GenerateReportParams } from '@/services/reportGenerationService';
import { useToast } from '@/hooks/use-toast';

export const useReportGeneration = () => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<any>(null);
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const generateReport = async (params: GenerateReportParams) => {
    setIsGenerating(true);
    setError(null);
    setProgress({ status: 'Starting generation...', agent: 'Initializing' });

    try {
      const result = await reportGenerationService.generateReport(params);
      
      setReport(result.report);
      setProgress({ status: 'Completed', agent: 'Done', executionLog: result.executionLog });
      
      toast({
        title: "Report Generated",
        description: "Your report has been successfully generated.",
      });

      return result.report;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to generate report';
      setError(errorMessage);
      
      toast({
        title: "Generation Failed",
        description: errorMessage,
        variant: "destructive",
      });
      
      throw err;
    } finally {
      setIsGenerating(false);
    }
  };

  const reset = () => {
    setIsGenerating(false);
    setProgress(null);
    setReport(null);
    setError(null);
  };

  return {
    generateReport,
    isGenerating,
    progress,
    report,
    error,
    reset
  };
};
