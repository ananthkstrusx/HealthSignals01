import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type ValidationStatus = 'pending' | 'approved' | 'rejected' | 'modified';

export interface ForecastValidation {
  id: string;
  patient_id: string;
  forecast_generated_at: string;
  horizon_hours: number;
  watch_points: string[] | null;
  key_drivers: string[] | null;
  prediction_text: string | null;
  risk_level: string | null;
  confidence: number | null;
  validation_status: ValidationStatus;
  validated_by: string | null;
  validated_at: string | null;
  validation_notes: string | null;
  modified_watch_points: string[] | null;
  modified_key_drivers: string[] | null;
  modified_prediction_text: string | null;
  modified_risk_level: string | null;
  created_at: string;
  updated_at: string;
}

export interface ValidationSubmission {
  patient_id: string;
  forecast_generated_at: string;
  horizon_hours: number;
  watch_points?: string[];
  key_drivers?: string[];
  prediction_text?: string;
  risk_level?: string;
  confidence?: number;
  validation_status: ValidationStatus;
  validation_notes?: string;
  modified_watch_points?: string[];
  modified_key_drivers?: string[];
  modified_prediction_text?: string;
  modified_risk_level?: string;
}

/**
 * Hook to check if forecast insights have been validated by a physician
 */
export function useForecastValidation(patientId: string | undefined, forecastGeneratedAt: string | undefined) {
  return useQuery({
    queryKey: ['forecast-validation', patientId, forecastGeneratedAt],
    queryFn: async (): Promise<ForecastValidation[] | null> => {
      if (!patientId || !forecastGeneratedAt) return null;

      const { data, error } = await supabase
        .from('forecast_physician_validations')
        .select('*')
        .eq('patient_id', patientId)
        .eq('forecast_generated_at', forecastGeneratedAt)
        .order('horizon_hours', { ascending: true });

      if (error) {
        console.error('Error fetching forecast validations:', error);
        return null;
      }

      return data as ForecastValidation[];
    },
    enabled: !!patientId && !!forecastGeneratedAt,
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * Hook for physicians to validate forecast insights
 */
export function useValidateForecast() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (submission: ValidationSubmission) => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('forecast_physician_validations')
        .upsert({
          ...submission,
          validated_by: user.id,
          validated_at: new Date().toISOString(),
        }, {
          onConflict: 'patient_id,forecast_generated_at,horizon_hours'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ 
        queryKey: ['forecast-validation', variables.patient_id, variables.forecast_generated_at] 
      });
    },
  });
}

/**
 * Check if user has provider role for validation
 */
export function useCanValidateForecast() {
  const { hasPermission } = useAuth();
  // Cast to any to avoid strict enum checking - roles are validated server-side
  return hasPermission(['healthcare_provider', 'admin', 'super_user'] as any);
}

/**
 * Check if forecast insights are validated and should be shown
 */
export function isInsightValidated(
  validations: ForecastValidation[] | null | undefined,
  horizonHours?: number
): boolean {
  if (!validations || validations.length === 0) return false;
  
  if (horizonHours !== undefined) {
    const validation = validations.find(v => v.horizon_hours === horizonHours);
    return validation?.validation_status === 'approved' || validation?.validation_status === 'modified';
  }
  
  // Check if any validation exists and is approved
  return validations.some(v => 
    v.validation_status === 'approved' || v.validation_status === 'modified'
  );
}

/**
 * Get validated content (uses modified if available, otherwise original)
 */
export function getValidatedContent(
  validation: ForecastValidation | undefined,
  field: 'watch_points' | 'key_drivers' | 'prediction_text' | 'risk_level'
): string[] | string | null {
  if (!validation) return null;
  
  const modifiedField = `modified_${field}` as keyof ForecastValidation;
  const modifiedValue = validation[modifiedField];
  
  if (modifiedValue !== null && modifiedValue !== undefined) {
    return modifiedValue as string[] | string;
  }
  
  return validation[field] as string[] | string | null;
}
