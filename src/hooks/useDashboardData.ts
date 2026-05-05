
import { useEffect, useState } from 'react';
import { useBiomarkerReadings } from './useBiomarkerReadings';
import { isValidUUID } from '@/utils/validation';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

export const useDashboardData = (userId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const effectiveUserId = userId || user?.id;
  const [isGeneratingSample, setIsGeneratingSample] = useState(false);
  
  const {
    latestReading,
    isLoading,
    generateSampleData,
    wellnessScore,
    vitals,
    biomarkers,
    refetchData
  } = useBiomarkerReadings(effectiveUserId);

  useEffect(() => {
    const checkAndGenerateSampleData = async () => {
      if (effectiveUserId && !isLoading && !latestReading && !isGeneratingSample) {
        if (isValidUUID(effectiveUserId)) {
          try {
            setIsGeneratingSample(true);
            
            // Check if there are any existing AcuVital scans with proper error handling
            const { count, error } = await supabase
              .from('acuvital_scans')
              .select('*', { count: 'exact', head: true })
              .eq('user_id', effectiveUserId);
              
            if (error) {
              console.error('Error checking for existing AcuVital scans:', error);
              // Don't throw here, just log and continue
              setIsGeneratingSample(false);
              return;
            }
            
            // Disable automatic sample data generation to ensure real values are displayed
            if (count === 0) {
              console.log("No readings found, but not auto-generating sample data to preserve real scan results");
              // Comment out automatic sample generation to ensure real HRV values are displayed
              // Users can manually generate sample data if needed via the UI
            }
          } catch (error) {
            console.error('Error in sample data generation:', error);
            // Don't show error toast for schema cache issues
            if (!error?.message?.includes('schema cache')) {
              toast({
                variant: "destructive",
                title: "Data Generation Error",
                description: "There was an issue generating sample data. Please try again later.",
              });
            }
          } finally {
            setIsGeneratingSample(false);
          }
        }
      }
    };
    
    // Add a delay and retry mechanism for schema cache issues
    const timer = setTimeout(() => {
      checkAndGenerateSampleData();
    }, 2000); // Increased delay to 2 seconds
    
    return () => clearTimeout(timer);
  }, [effectiveUserId, isLoading, latestReading, isGeneratingSample, toast]);

  return {
    latestReading,
    isLoading,
    generateSampleData,
    wellnessScore,
    vitals,
    biomarkers,
    refetchData: refetchData || (() => {
      console.log('Refetch function not available');
    })
  };
};
