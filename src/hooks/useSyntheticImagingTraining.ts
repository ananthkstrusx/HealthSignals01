
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { secureLog } from '@/utils/secureLogger';

interface SyntheticImagingData {
  id: string;
  image_type: string;
  condition_type: string;
  ethnicity: string;
  synthetic_image_url: string;
  ground_truth_mask: any;
  annotations: any;
  confidence_score: number;
  training_metadata: any;
  created_at: string;
}

export const useSyntheticImagingTraining = () => {
  const [trainingData, setTrainingData] = useState<SyntheticImagingData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const loadTrainingData = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('synthetic_imaging_training_data' as any)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const typedData = (data || []) as unknown as SyntheticImagingData[];
      setTrainingData(typedData);
    } catch (error) {
      secureLog.error('Error loading synthetic imaging training data:', error);
      toast({
        title: "Error loading training data",
        description: "Failed to load synthetic imaging training data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateMoreData = async (imageType: string, conditionType: string, ethnicity: string) => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const syntheticEntry = {
        user_id: user.id,
        image_type: imageType,
        condition_type: conditionType,
        ethnicity,
        synthetic_image_url: `/synthetic/${imageType}_${conditionType}_${ethnicity}_${Date.now()}.jpg`,
        ground_truth_mask: { generated: true },
        annotations: { synthetic: true, generated_at: new Date().toISOString() },
        training_metadata: { 
          generated_by: 'system', 
          image_type: imageType, 
          condition_type: conditionType,
          ethnicity 
        }
      };

      const { error } = await supabase
        .from('synthetic_imaging_training_data' as any)
        .insert([syntheticEntry]);

      if (error) throw error;

      toast({
        title: "Training data generated",
        description: `New ${conditionType} ${imageType} for ${ethnicity} ethnicity has been generated`,
      });

      await loadTrainingData();
    } catch (error) {
      secureLog.error('Error generating imaging training data:', error);
      toast({
        title: "Generation failed",
        description: "Failed to generate new imaging training data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTrainingData();
  }, []);

  return {
    trainingData,
    isLoading,
    loadTrainingData,
    generateMoreData
  };
};
