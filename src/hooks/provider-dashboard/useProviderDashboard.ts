
import { useDashboardMetrics } from './useDashboardMetrics';
import { useWellbeingTrends } from './useWellbeingTrends';
import { useBehavioralCompliance } from './useBehavioralCompliance';
import { useDashboardAlerts } from './useDashboardAlerts';
import { useDashboardMutations } from './useDashboardMutations';

export const useProviderDashboard = (organizationId?: string) => {
  const { data: metrics, isLoading: metricsLoading } = useDashboardMetrics(organizationId);
  const { data: trends, isLoading: trendsLoading } = useWellbeingTrends(organizationId);
  const { data: compliance, isLoading: complianceLoading } = useBehavioralCompliance(organizationId);
  const { data: alerts, isLoading: alertsLoading } = useDashboardAlerts(organizationId);
  
  const {
    saveMetrics,
    saveTrends,
    saveCompliance,
    isSaving
  } = useDashboardMutations();

  const isLoading = metricsLoading || trendsLoading || complianceLoading || alertsLoading;

  return {
    metrics,
    trends,
    compliance,
    alerts,
    isLoading,
    saveMetrics,
    saveTrends,
    saveCompliance,
    isSaving
  };
};

// Re-export types for backward compatibility
export type {
  DashboardMetrics,
  WellbeingTrend,
  BehavioralCompliance,
  DashboardAlert
} from './types';
