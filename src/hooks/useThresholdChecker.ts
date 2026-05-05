
import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

export const useThresholdChecker = () => {
  const { toast } = useToast();

  const checkThresholds = useCallback(async (
    userId: string,
    parameterName: string,
    parameterType: string,
    measuredValue: number
  ) => {
    try {
      console.log('Checking thresholds for:', { userId, parameterName, parameterType, measuredValue });
      
      const { error } = await supabase.rpc('check_threshold_alerts', {
        p_user_id: userId,
        p_parameter_name: parameterName,
        p_parameter_type: parameterType,
        p_measured_value: measuredValue
      });

      if (error) {
        console.error('Error checking thresholds:', error);
        return;
      }

      console.log('Threshold check completed successfully');
    } catch (error: any) {
      console.error('Error in threshold checking:', error);
      toast({
        title: 'Warning',
        description: 'Could not check thresholds for this measurement',
        variant: 'default'
      });
    }
  }, [toast]);

  return { checkThresholds };
};
