
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface WeightConfig {
  id: string;
  name: string;
  currentWeight: number;
  scientificRange: { min: number; max: number };
  rationale: string;
  evidenceLevel: 'High' | 'Moderate' | 'Low' | 'Limited';
}

interface DatabaseWeightConfig {
  id: string;
  user_id: string;
  service_id: string;
  service_name: string;
  weight_value: number;
  scientific_range_min: number;
  scientific_range_max: number;
  rationale: string;
  evidence_level: string;
  created_at: string;
  updated_at: string;
}

const DEFAULT_WEIGHTS: WeightConfig[] = [
  {
    id: 'biomarkers',
    name: 'AI Biomarkers',
    currentWeight: 15,
    scientificRange: { min: 15, max: 25 },
    rationale: 'Objective laboratory data with strong predictive value for health outcomes',
    evidenceLevel: 'High'
  },
  {
    id: 'disease-progression',
    name: 'AI Disease Progression',
    currentWeight: 11,
    scientificRange: { min: 10, max: 20 },
    rationale: 'Clinical risk scores validated in large population studies',
    evidenceLevel: 'High'
  },
  {
    id: 'diagnostic-data',
    name: 'Diagnostic Data',
    currentWeight: 17,
    scientificRange: { min: 15, max: 25 },
    rationale: 'Laboratory tests, radiology, and cancer markers providing direct clinical evidence',
    evidenceLevel: 'High'
  },
  {
    id: 'clinical-data',
    name: 'Clinical Data',
    currentWeight: 11,
    scientificRange: { min: 10, max: 20 },
    rationale: 'Clinical encounters, diagnoses, procedures, and medical history from healthcare providers',
    evidenceLevel: 'High'
  },
  {
    id: 'imaging',
    name: 'AI Imaging',
    currentWeight: 7,
    scientificRange: { min: 8, max: 15 },
    rationale: 'Structural and functional imaging provides direct health insights',
    evidenceLevel: 'High'
  },
  {
    id: 'ecg',
    name: 'AI ECG',
    currentWeight: 6,
    scientificRange: { min: 5, max: 12 },
    rationale: 'Cardiac rhythm analysis with established clinical correlation',
    evidenceLevel: 'Moderate'
  },
  {
    id: 'cognitive',
    name: 'AI Cognitive',
    currentWeight: 5,
    scientificRange: { min: 5, max: 10 },
    rationale: 'Cognitive function assessment for neurological health evaluation',
    evidenceLevel: 'Moderate'
  },
  {
    id: 'dermatology',
    name: 'AI Dermatology',
    currentWeight: 3,
    scientificRange: { min: 2, max: 8 },
    rationale: 'Skin health as indicator of systemic conditions and external factors',
    evidenceLevel: 'Moderate'
  },
  {
    id: 'symptoms',
    name: 'AI Symptoms',
    currentWeight: 2,
    scientificRange: { min: 2, max: 8 },
    rationale: 'Self-reported symptoms with moderate predictive accuracy',
    evidenceLevel: 'Moderate'
  },
  {
    id: 'lifestyle',
    name: 'AI Lifestyle',
    currentWeight: 0,
    scientificRange: { min: 0, max: 5 },
    rationale: 'Lifestyle factors with long-term health impact, variable short-term correlation',
    evidenceLevel: 'Moderate'
  },
  {
    id: 'nudging-rewards',
    name: 'AI Nudging & Rewards',
    currentWeight: 0,
    scientificRange: { min: 0, max: 8 },
    rationale: 'Patient compliance and behavioral insights - under development',
    evidenceLevel: 'Limited'
  },
  {
    id: 'cancer-intelligence',
    name: 'AI Cancer Intelligence',
    currentWeight: 8,
    scientificRange: { min: 5, max: 15 },
    rationale: 'Cancer risk assessment with family history and clinical correlation',
    evidenceLevel: 'High'
  },
  {
    id: 'asd-360',
    name: 'AI ASD 360',
    currentWeight: 6,
    scientificRange: { min: 3, max: 12 },
    rationale: 'Autism spectrum disorder screening with validated assessment tools',
    evidenceLevel: 'High'
  },
  {
    id: 'genomics',
    name: 'AI Genomics',
    currentWeight: 5,
    scientificRange: { min: 3, max: 10 },
    rationale: 'Genetic risk analysis and pharmacogenomics insights',
    evidenceLevel: 'Moderate'
  },
  {
    id: 'eye-analysis',
    name: 'AI Eye Analysis',
    currentWeight: 4,
    scientificRange: { min: 2, max: 8 },
    rationale: 'Eye health diagnostics and multimodal retinal analysis',
    evidenceLevel: 'Moderate'
  },
  {
    id: 'neuro-psychiatry',
    name: 'AI Neuro Psychiatry',
    currentWeight: 0,
    scientificRange: { min: 0, max: 12 },
    rationale: 'Mental health and psychiatric assessments - under development',
    evidenceLevel: 'Limited'
  }
];

export const useAIWellBeingWeightConfigs = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [weights, setWeights] = useState<WeightConfig[]>(DEFAULT_WEIGHTS);
  const [isLoading, setIsLoading] = useState(false);

  const loadWeightConfigs = async () => {
    if (!user?.id) {
      setWeights(DEFAULT_WEIGHTS);
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_wellbeing_weight_configs')
        .select('*')
        .eq('user_id', user.id);

      if (error) {
        console.error('Error loading weight configs:', error);
        setWeights(DEFAULT_WEIGHTS);
        return;
      }

      if (data && data.length > 0) {
        // Convert database format to component format
        const loadedWeights = DEFAULT_WEIGHTS.map(defaultWeight => {
          const dbWeight = data.find((w: DatabaseWeightConfig) => w.service_id === defaultWeight.id);
          if (dbWeight) {
            return {
              ...defaultWeight,
              currentWeight: dbWeight.weight_value
            };
          }
          return defaultWeight;
        });
        setWeights(loadedWeights);
      } else {
        // No saved configs, use defaults
        setWeights(DEFAULT_WEIGHTS);
      }
    } catch (error) {
      console.error('Unexpected error loading weight configs:', error);
      setWeights(DEFAULT_WEIGHTS);
    } finally {
      setIsLoading(false);
    }
  };

  const saveWeightConfigs = async (): Promise<boolean> => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "You must be logged in to save configurations",
        variant: "destructive",
      });
      return false;
    }

    const totalWeight = weights.reduce((sum, w) => sum + w.currentWeight, 0);
    if (Math.abs(totalWeight - 100) > 1) {
      toast({
        title: "Configuration Error",
        description: `Total weight must equal 100%. Current total: ${totalWeight}%`,
        variant: "destructive",
      });
      return false;
    }

    setIsLoading(true);
    try {
      // First, delete existing configs for this user
      await supabase
        .from('ai_wellbeing_weight_configs')
        .delete()
        .eq('user_id', user.id);

      // Then insert new configs
      const configsToInsert = weights.map(weight => ({
        user_id: user.id,
        service_id: weight.id,
        service_name: weight.name,
        weight_value: weight.currentWeight,
        scientific_range_min: weight.scientificRange.min,
        scientific_range_max: weight.scientificRange.max,
        rationale: weight.rationale,
        evidence_level: weight.evidenceLevel
      }));

      const { error } = await supabase
        .from('ai_wellbeing_weight_configs')
        .insert(configsToInsert);

      if (error) {
        console.error('Error saving weight configs:', error);
        toast({
          title: "Error",
          description: "Failed to save weight configuration",
          variant: "destructive",
        });
        return false;
      }

      toast({
        title: "Configuration Saved",
        description: "Weight configuration has been successfully updated",
      });
      return true;
    } catch (error) {
      console.error('Unexpected error saving weight configs:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const updateWeight = (id: string, newWeight: number) => {
    setWeights(prev => prev.map(w => 
      w.id === id ? { ...w, currentWeight: newWeight } : w
    ));
  };

  const resetToDefaults = () => {
    setWeights(DEFAULT_WEIGHTS.map(w => ({ ...w })));
    toast({
      title: "Weights Reset",
      description: "All weights have been reset to scientifically recommended defaults",
    });
  };

  useEffect(() => {
    loadWeightConfigs();
  }, [user?.id]);

  return {
    weights,
    isLoading,
    updateWeight,
    saveWeightConfigs,
    resetToDefaults,
    loadWeightConfigs
  };
};
