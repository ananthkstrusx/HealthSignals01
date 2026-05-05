import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type TherapyType = 'medication' | 'therapy' | 'lifestyle' | 'custom';

export interface OrganImpact {
  system: string;
  impact: 'positive' | 'neutral' | 'negative';
  description: string;
}

export interface TherapyPrediction {
  effectiveness_score: number;
  effectiveness_label: 'Low' | 'Moderate' | 'Good' | 'Excellent';
  expected_timeline?: string;
  organ_system_impacts: OrganImpact[];
  considerations: string[];
  confidence_level: 'low' | 'medium' | 'high';
  rationale: string;
  data_quality_notes?: string;
}

export interface SimulationResult {
  success: boolean;
  simulation_id: string;
  twin_id: string;
  therapy: {
    type: TherapyType;
    name: string;
    custom_query?: string;
  };
  prediction: TherapyPrediction;
  context_summary: {
    organ_scores_available: number;
    vitals_records: number;
    lab_records: number;
    learning_artifacts: number;
    trends_detected: number;
  };
  governance: {
    operational_binding: false;
    is_advisory_only: true;
    disclaimer: string;
  };
  timestamp: string;
}

interface UseTherapySimulationOptions {
  twinId: string;
}

export function useTherapySimulation({ twinId }: UseTherapySimulationOptions) {
  const [isSimulating, setIsSimulating] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const simulate = async (
    therapyType: TherapyType,
    therapyName: string,
    customQuery?: string
  ): Promise<SimulationResult | null> => {
    if (!twinId) {
      toast.error('Twin ID is required for simulation');
      return null;
    }

    setIsSimulating(true);
    setError(null);
    setResult(null);

    try {
      const { data, error: invokeError } = await supabase.functions.invoke('pllm-therapy-simulator', {
        body: {
          twin_id: twinId,
          therapy_type: therapyType,
          therapy_name: therapyName,
          custom_query: customQuery
        }
      });

      if (invokeError) {
        throw new Error(invokeError.message);
      }

      if (!data?.success) {
        throw new Error(data?.error || 'Simulation failed');
      }

      const simulationResult = data as SimulationResult;
      setResult(simulationResult);
      
      toast.success(`Simulation complete: ${simulationResult.prediction.effectiveness_label} effectiveness predicted`);
      
      return simulationResult;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      toast.error(`Simulation failed: ${errorMessage}`);
      return null;
    } finally {
      setIsSimulating(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
  };

  return {
    simulate,
    reset,
    isSimulating,
    result,
    error
  };
}

// Common medication categories for the dropdown
export const MEDICATION_OPTIONS = [
  { category: 'Cardiovascular', items: [
    { name: 'Metoprolol (Beta Blocker)', type: 'medication' as const },
    { name: 'Lisinopril (ACE Inhibitor)', type: 'medication' as const },
    { name: 'Amlodipine (Calcium Channel Blocker)', type: 'medication' as const },
    { name: 'Atorvastatin (Statin)', type: 'medication' as const },
    { name: 'Aspirin (Antiplatelet)', type: 'medication' as const },
  ]},
  { category: 'Metabolic', items: [
    { name: 'Metformin (Biguanide)', type: 'medication' as const },
    { name: 'Glipizide (Sulfonylurea)', type: 'medication' as const },
    { name: 'Insulin Glargine', type: 'medication' as const },
    { name: 'Semaglutide (GLP-1 RA)', type: 'medication' as const },
  ]},
  { category: 'Renal/Liver', items: [
    { name: 'Furosemide (Loop Diuretic)', type: 'medication' as const },
    { name: 'Spironolactone (K-sparing Diuretic)', type: 'medication' as const },
  ]},
  { category: 'Neurological', items: [
    { name: 'Sertraline (SSRI)', type: 'medication' as const },
    { name: 'Gabapentin (Anticonvulsant)', type: 'medication' as const },
  ]},
];

export const THERAPY_OPTIONS = [
  { category: 'Physical', items: [
    { name: 'Cardiac Rehabilitation Program', type: 'therapy' as const },
    { name: 'Physical Therapy (Strength Training)', type: 'therapy' as const },
    { name: 'Pulmonary Rehabilitation', type: 'therapy' as const },
  ]},
  { category: 'Dietary', items: [
    { name: 'Mediterranean Diet', type: 'therapy' as const },
    { name: 'DASH Diet', type: 'therapy' as const },
    { name: 'Low-Sodium Diet', type: 'therapy' as const },
    { name: 'Diabetic Diet Plan', type: 'therapy' as const },
  ]},
  { category: 'Behavioral', items: [
    { name: 'Cognitive Behavioral Therapy', type: 'therapy' as const },
    { name: 'Stress Management Program', type: 'therapy' as const },
    { name: 'Sleep Hygiene Optimization', type: 'therapy' as const },
  ]},
];

export const LIFESTYLE_OPTIONS = [
  { category: 'Exercise', items: [
    { name: '30 minutes daily walking', type: 'lifestyle' as const },
    { name: 'High-intensity interval training (HIIT)', type: 'lifestyle' as const },
    { name: 'Swimming 3x weekly', type: 'lifestyle' as const },
  ]},
  { category: 'Habit Changes', items: [
    { name: 'Smoking cessation', type: 'lifestyle' as const },
    { name: 'Alcohol reduction', type: 'lifestyle' as const },
    { name: 'Improved sleep schedule', type: 'lifestyle' as const },
  ]},
];
