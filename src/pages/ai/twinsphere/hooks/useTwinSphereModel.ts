import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface OrganSystem {
  name: string;
  score: number;
  parameters: Record<string, number>;
  status: 'healthy' | 'warning' | 'critical';
  dataSource?: string;
  lastUpdated?: string | null;
}

export interface TwinSphereModel {
  id: string;
  patient_id: string;
  model_version: string;
  organ_systems: Record<string, OrganSystem>;
  baseline_parameters: Record<string, any>;
  personalized_coefficients: Record<string, number>;
  model_confidence: number;
  calibration_source: string;
  last_calibrated_at: string | null;
  created_at: string;
  updated_at: string;
}

export function useTwinSphereModel(patientId?: string) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: model, isLoading, refetch } = useQuery({
    queryKey: ["twinsphere-model", patientId],
    queryFn: async () => {
      if (!patientId) return null;
      const { data, error } = await supabase
        .from("twinsphere_patient_models")
        .select("*")
        .eq("patient_id", patientId)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as TwinSphereModel | null;
    },
    enabled: !!patientId,
  });

  const initializeMutation = useMutation({
    mutationFn: async () => {
      if (!patientId) throw new Error("No patient selected");
      const { data, error } = await supabase.functions.invoke("twinsphere-engine", {
        body: { action: "initialize_model", patient_id: patientId, data: {} },
      });
      if (error) throw error;
      return data.model;
    },
    onSuccess: () => {
      toast({ title: "TwinSphere™ Initialized", description: "Your personalized model is ready." });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-model", patientId] });
    },
    onError: (error: any) => {
      toast({ title: "Initialization Failed", description: error.message, variant: "destructive" });
    },
  });

  const calibrateMutation = useMutation({
    mutationFn: async () => {
      if (!patientId) throw new Error("No patient selected");
      const { data, error } = await supabase.functions.invoke("twinsphere-engine", {
        body: { action: "calibrate", patient_id: patientId },
      });
      if (error) throw error;
      return data.model;
    },
    onSuccess: () => {
      toast({ title: "Calibration Complete", description: "Preferences recorded. Changes apply during offline validation only." });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-model", patientId] });
    },
    onError: (error: any) => {
      toast({ title: "Calibration Failed", description: error.message, variant: "destructive" });
    },
  });

  return {
    model,
    isLoading,
    refetch,
    initializeModel: initializeMutation.mutate,
    calibrateModel: calibrateMutation.mutate,
    isInitializing: initializeMutation.isPending,
    isCalibrating: calibrateMutation.isPending,
  };
}
