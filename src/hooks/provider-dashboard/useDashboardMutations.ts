
import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import type { DashboardMetrics, WellbeingTrend, BehavioralCompliance } from './types';

export const useDashboardMutations = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Mutation to save metrics
  const saveMetricsMutation = useMutation({
    mutationFn: async (metricsData: DashboardMetrics) => {
      const { error } = await supabase
        .from('provider_dashboard_metrics')
        .upsert(metricsData, {
          onConflict: 'organization_id,metric_date'
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['provider-dashboard-metrics'] });
      toast({
        title: "Dashboard metrics saved",
        description: "Your dashboard metrics have been successfully saved.",
      });
    },
    onError: (error) => {
      console.error('Error saving metrics:', error);
      toast({
        variant: "destructive",
        title: "Error saving metrics",
        description: "Failed to save dashboard metrics. Please try again.",
      });
    }
  });

  // Mutation to save trends
  const saveTrendsMutation = useMutation({
    mutationFn: async (trendsData: WellbeingTrend[]) => {
      const { error } = await supabase
        .from('wellbeing_trends')
        .upsert(trendsData, {
          onConflict: 'organization_id,month_year'
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wellbeing-trends'] });
    }
  });

  // Mutation to save compliance data
  const saveComplianceMutation = useMutation({
    mutationFn: async (complianceData: BehavioralCompliance[]) => {
      const { error } = await supabase
        .from('behavioral_compliance')
        .upsert(complianceData, {
          onConflict: 'organization_id,category,metric_date'
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['behavioral-compliance'] });
    }
  });

  // Helper functions to save data
  const saveMetrics = useCallback((metricsData: DashboardMetrics) => {
    saveMetricsMutation.mutate(metricsData);
  }, [saveMetricsMutation]);

  const saveTrends = useCallback((trendsData: WellbeingTrend[]) => {
    saveTrendsMutation.mutate(trendsData);
  }, [saveTrendsMutation]);

  const saveCompliance = useCallback((complianceData: BehavioralCompliance[]) => {
    saveComplianceMutation.mutate(complianceData);
  }, [saveComplianceMutation]);

  const isSaving = saveMetricsMutation.isPending || saveTrendsMutation.isPending || saveComplianceMutation.isPending;

  return {
    saveMetrics,
    saveTrends,
    saveCompliance,
    isSaving
  };
};
