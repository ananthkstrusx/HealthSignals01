import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { isValidUUID } from '@/utils/validation';
import { useDashboardStore } from '@/store/useDashboardStore';
import { DashboardHeader } from '@/components/dashboard/twinsphere/DashboardHeader';
import { KPITile, RiskLevel } from '@/components/dashboard/twinsphere/KPITile';
import { SectionPreamble, dashboardPreambles } from '@/components/dashboard/twinsphere/SectionPreamble';
import { RiskIndicatorsSection } from '@/components/dashboard/twinsphere/RiskIndicatorsSection';
import { NCESummaryWidget } from '@/components/nce/NCESummaryWidget';
import type { NCEInput } from '@/services/nce/nceTypes';
import { VitalsPanel } from '@/components/dashboard/twinsphere/drilldowns/VitalsPanel';
import { FunctionalHealthPanel } from '@/components/dashboard/twinsphere/drilldowns/FunctionalHealthPanel';
import { ActivityPanel } from '@/components/dashboard/twinsphere/drilldowns/ActivityPanel';
import { SymptomsPanel } from '@/components/dashboard/twinsphere/drilldowns/SymptomsPanel';
import { CarePanel } from '@/components/dashboard/twinsphere/drilldowns/CarePanel';
import { EMRPanel } from '@/components/dashboard/twinsphere/drilldowns/EMRPanel';
import { SuperUserMLSection } from '@/components/dashboard/SuperUserMLSection';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Accordion } from '@/components/ui/accordion';
import { AccordionSection } from '@/components/dashboard/AccordionSection';
import { useDashboardSectionConfig } from '@/hooks/useDashboardSectionConfig';
import { 
  Heart, 
  Activity, 
  Brain, 
  Footprints, 
  Stethoscope, 
  Calendar,
  TestTube,
  FileText,
  Loader2,
  LayoutDashboard,
  AlertTriangle,
  Cpu
} from 'lucide-react';
import { LucideIcon } from 'lucide-react';

type DrilldownType = 'vitals' | 'functional' | 'activity' | 'symptoms' | 'care' | 'biomarkers' | 'emr' | null;
type MainSectionId = 'health_overview' | 'vitals' | 'risk_assessment' | 'biomarkers' | 'appointments' | 'emr';

const sectionIcons: Record<MainSectionId, LucideIcon> = {
  health_overview: LayoutDashboard,
  vitals: Heart,
  risk_assessment: AlertTriangle,
  biomarkers: TestTube,
  appointments: Calendar,
  emr: FileText,
};

const Dashboard = () => {
  const { user } = useAuth();
  const { isAdmin, loading: permissionsLoading } = useSecurePermissions(user?.id);
  const { viewModel, loading, error, fetchAllData, refreshEMRData, subscribeToUpdates, unsubscribe } = useDashboardStore();
  const [activeDrilldown, setActiveDrilldown] = useState<DrilldownType>(null);
  const [emrRefreshing, setEmrRefreshing] = useState(false);
  const { visibleSections, getDefaultExpandedSections, loading: configLoading } = useDashboardSectionConfig('main');
  
  const defaultExpanded = useMemo(() => getDefaultExpandedSections(), [getDefaultExpandedSections]);
  
  // SECURITY FIX: Add safety check for ProfileProvider
  let profileData = null;
  try {
    const profileContext = useProfile();
    profileData = profileContext?.profileData;
  } catch (error) {
    console.warn('ProfileProvider not available, using fallback');
  }
  
  const safeUserId = user?.id && isValidUUID(user.id) ? user.id : undefined;
  
  // Check if user is super user (role-based OR email-based for developer)
  const isSuperUser = isAdmin() || user?.email?.toLowerCase().trim() === 'asubramanian@forecura.ai';

  // Fetch dashboard data on mount and subscribe to real-time updates
  useEffect(() => {
    if (safeUserId) {
      fetchAllData(safeUserId);
      subscribeToUpdates(safeUserId);
    }
    
    // Cleanup: unsubscribe on unmount
    return () => {
      unsubscribe();
    };
  }, [safeUserId, fetchAllData, subscribeToUpdates, unsubscribe]);

  // Get user's full name
  const getUserFullName = () => {
    if (profileData?.first_name || profileData?.last_name) {
      return `${profileData.first_name || ''} ${profileData.last_name || ''}`.trim();
    }
    if (!user) return '';
    const firstName = user.user_metadata?.first_name || '';
    const lastName = user.user_metadata?.last_name || '';
    if (firstName || lastName) {
      return `${firstName} ${lastName}`.trim();
    }
    return user.email ? user.email.split('@')[0] : 'User';
  };

  const handleEMRRefresh = async () => {
    if (safeUserId) {
      setEmrRefreshing(true);
      await refreshEMRData(safeUserId);
      setEmrRefreshing(false);
    }
  };

  // Helper to determine risk level from value
  const getRiskLevel = (value: number, thresholds: { good: number; mild: number; moderate: number }): RiskLevel => {
    if (value >= thresholds.good) return 'good';
    if (value >= thresholds.mild) return 'mild';
    if (value >= thresholds.moderate) return 'moderate';
    return 'high';
  };
  
  const isSectionVisible = (sectionId: MainSectionId) => 
    visibleSections.some(s => s.sectionId === sectionId);

  if (loading || configLoading) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading your health dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <Card>
          <CardContent className="p-6 text-center text-destructive">
            Error loading dashboard: {error}
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6 bg-gradient-to-b from-united-blue-muted via-white to-united-blue-muted dark:from-slate-950 dark:via-slate-900/50 dark:to-slate-950 min-h-screen">
      {/* Page Title - United Airlines Style Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b-2 border-united-navy">
        <h1 className="text-2xl sm:text-3xl font-bold text-united-navy dark:text-white">Forecura TwinSphere™ Health Dashboard</h1>
        <div className="text-xs sm:text-sm px-3 py-1 rounded-full bg-united-blue-muted dark:bg-united-navy-light text-united-navy dark:text-slate-300 border border-united-blue/20">
          Last updated: {new Date().toLocaleDateString()}
        </div>
      </div>

      {/* Super User ML Training Section - Visible only to super users */}
      {isSuperUser && !permissionsLoading && (
        <SuperUserMLSection />
      )}

      {/* Accordion Sections - RBAC Filtered */}
      <Accordion 
        type="multiple" 
        defaultValue={defaultExpanded}
        className="space-y-3"
      >
        {/* Health Overview Section */}
        {isSectionVisible('health_overview') && (
          <AccordionSection
            sectionId="health_overview"
            title="Health Overview & TwinSphere™"
            icon={sectionIcons.health_overview}
          >
            <div className="space-y-4 pt-2">
              {/* Health Overview Preamble */}
              <SectionPreamble {...dashboardPreambles.healthScores} />

              {/* Dashboard Header with Avatar & Health Scores */}
              <DashboardHeader
                healthScore={viewModel?.health_score ?? null}
                stabilityIndex={viewModel?.stability_index ?? null}
                avatarState={viewModel?.avatar_state ?? null}
                currentState={viewModel?.current_state ?? null}
                forecastMessage={viewModel?.forecast_message ?? null}
                userName={getUserFullName()}
              />
            </div>
          </AccordionSection>
        )}

        {/* Real-Time Vitals Section */}
        {isSectionVisible('vitals') && (
          <AccordionSection
            sectionId="vitals"
            title="Real-Time Vitals"
            icon={sectionIcons.vitals}
          >
            <div className="space-y-4 pt-2">
              {/* Primary Vitals Preamble */}
              <SectionPreamble {...dashboardPreambles.primaryVitals} />

              {/* Combined KPI Tiles - Horizontal scrollable row */}
              <div className="flex flex-wrap gap-3 sm:gap-4">
                {/* Heart Rate */}
                {viewModel?.vitals?.heart_rate && viewModel.vitals.heart_rate > 0 && (
                  <KPITile
                    title="Heart Rate"
                    value={viewModel.vitals.heart_rate}
                    unit="bpm"
                    icon={<Heart className="w-4 h-4" />}
                    riskLevel={getRiskLevel(viewModel.vitals.heart_rate, { good: 60, mild: 50, moderate: 40 })}
                    trend="stable"
                    source="vitalfusion"
                    onClick={() => setActiveDrilldown('vitals')}
                  />
                )}
                
                {/* Blood Pressure */}
                {viewModel?.vitals?.systolic_bp && viewModel.vitals.systolic_bp > 0 && (
                  <KPITile
                    title="Blood Pressure"
                    value={`${Math.round(viewModel.vitals.systolic_bp)}/${Math.round(viewModel.vitals.diastolic_bp || 0)}`}
                    unit="mmHg"
                    icon={<Heart className="w-4 h-4" />}
                    riskLevel={getRiskLevel(140 - viewModel.vitals.systolic_bp, { good: 20, mild: 10, moderate: 0 })}
                    source="vitalfusion"
                    onClick={() => setActiveDrilldown('vitals')}
                  />
                )}

                {/* SpO₂ */}
                {viewModel?.vitals?.spo2 && viewModel.vitals.spo2 > 0 && (
                  <KPITile
                    title="SpO₂"
                    value={Math.round(viewModel.vitals.spo2)}
                    unit="%"
                    icon={<Activity className="w-4 h-4" />}
                    riskLevel={getRiskLevel(viewModel.vitals.spo2, { good: 95, mild: 92, moderate: 88 })}
                    trend="stable"
                    source="vitalfusion"
                    onClick={() => setActiveDrilldown('vitals')}
                  />
                )}

                {/* Hemoglobin */}
                {((viewModel?.vitals as any)?.hemoglobin || viewModel?.biomarkers?.values?.hemoglobin?.value) && (
                  <KPITile
                    title="Hemoglobin"
                    value={(viewModel?.vitals as any)?.hemoglobin || viewModel?.biomarkers?.values?.hemoglobin?.value}
                    unit="g/dL"
                    icon={<TestTube className="w-4 h-4" />}
                    riskLevel={getRiskLevel((viewModel?.vitals as any)?.hemoglobin || viewModel?.biomarkers?.values?.hemoglobin?.value, { good: 12, mild: 10, moderate: 8 })}
                    source="vitalfusion"
                    onClick={() => setActiveDrilldown('vitals')}
                  />
                )}

                {/* HbA1c */}
                {viewModel?.biomarkers?.values?.hba1c?.value && (
                  <KPITile
                    title="HbA1c"
                    value={viewModel.biomarkers.values.hba1c.value}
                    unit="%"
                    subtitle="Glycated Hemoglobin"
                    icon={<TestTube className="w-4 h-4" />}
                    riskLevel={getRiskLevel(7.0 - viewModel.biomarkers.values.hba1c.value, { good: 1.3, mild: 0.5, moderate: 0 })}
                    source="vitalfusion"
                    onClick={() => setActiveDrilldown('vitals')}
                  />
                )}

                {/* Stress Score */}
                {viewModel?.functional_health?.autonomic_stress_score !== undefined && (
                  <KPITile
                    title="Stress Score"
                    value={100 - viewModel.functional_health.autonomic_stress_score}
                    unit="%"
                    subtitle="Autonomic balance"
                    icon={<Brain className="w-4 h-4" />}
                    riskLevel={getRiskLevel(100 - viewModel.functional_health.autonomic_stress_score, { good: 70, mild: 50, moderate: 30 })}
                    source="vitalfusion"
                    onClick={() => setActiveDrilldown('functional')}
                  />
                )}

                {/* Respiratory */}
                {viewModel?.functional_health?.respiratory_dynamics_score !== undefined && viewModel.functional_health.respiratory_dynamics_score > 0 && (
                  <KPITile
                    title="Respiratory"
                    value={viewModel.functional_health.respiratory_dynamics_score}
                    unit="%"
                    subtitle="Dynamics score"
                    icon={<Activity className="w-4 h-4" />}
                    riskLevel={getRiskLevel(viewModel.functional_health.respiratory_dynamics_score, { good: 70, mild: 50, moderate: 30 })}
                    source="vitalfusion"
                    onClick={() => setActiveDrilldown('functional')}
                  />
                )}

                {/* Hydration */}
                {(viewModel?.vitals?.hydration || viewModel?.biomarkers?.values?.hydration?.value) && (
                  <KPITile
                    title="Hydration"
                    value={viewModel?.vitals?.hydration || viewModel?.biomarkers?.values?.hydration?.value || 0}
                    unit="%"
                    subtitle="Estimated"
                    icon={<Activity className="w-4 h-4" />}
                    riskLevel={getRiskLevel(viewModel?.vitals?.hydration || viewModel?.biomarkers?.values?.hydration?.value || 70, { good: 70, mild: 55, moderate: 40 })}
                    source="vitalfusion"
                    onClick={() => setActiveDrilldown('vitals')}
                  />
                )}

                {/* Steps */}
                {viewModel?.activity?.steps !== undefined && viewModel.activity.steps > 0 && (
                  <KPITile
                    title="Steps"
                    value={viewModel.activity.steps.toLocaleString()}
                    subtitle="Today"
                    icon={<Footprints className="w-4 h-4" />}
                    riskLevel={getRiskLevel(viewModel.activity.steps / 100, { good: 80, mild: 50, moderate: 30 })}
                    trend="up"
                    trendValue="+12%"
                    source="vitalfusion"
                    onClick={() => setActiveDrilldown('activity')}
                  />
                )}

                {/* Symptoms - always show */}
                <KPITile
                  title="Symptoms"
                  value={viewModel?.symptoms?.length || 0}
                  subtitle="Logged"
                  icon={<Stethoscope className="w-4 h-4" />}
                  riskLevel={(viewModel?.symptoms?.length || 0) === 0 ? 'good' : (viewModel?.symptoms?.length || 0) <= 2 ? 'mild' : 'moderate'}
                  source="hdm"
                  onClick={() => setActiveDrilldown('symptoms')}
                />
              </div>
            </div>
          </AccordionSection>
        )}

        {/* AI Risk Assessment Section */}
        {isSectionVisible('risk_assessment') && (
          <AccordionSection
            sectionId="risk_assessment"
            title="AI Risk Assessment"
            icon={sectionIcons.risk_assessment}
          >
            <div className="pt-2 space-y-4">
              <RiskIndicatorsSection riskScores={viewModel?.risk_scores || {}} />
              <NCESummaryWidget
                input={{
                  userId: 'current-patient',
                  timestamp: new Date().toISOString(),
                  physio: {
                    heartRate: viewModel?.vitals?.heart_rate,
                    systolicBP: viewModel?.vitals?.systolic_bp,
                    diastolicBP: viewModel?.vitals?.diastolic_bp,
                    spO2: viewModel?.vitals?.spo2,
                    respiratoryRate: viewModel?.vitals?.respiratory_rate,
                  },
                } as NCEInput}
                compact
                showLink
              />
            </div>
          </AccordionSection>
        )}

        {/* Appointments & Care Section */}
        {isSectionVisible('appointments') && (
          <AccordionSection
            sectionId="appointments"
            title="Appointments & Care"
            icon={sectionIcons.appointments}
          >
            <div className="flex flex-wrap gap-3 sm:gap-4 pt-2">
              {/* Appointments */}
              <KPITile
                title="Appointments"
                value={viewModel?.appointments?.filter(a => a.status === 'scheduled').length || 0}
                subtitle="Upcoming"
                icon={<Calendar className="w-4 h-4" />}
                riskLevel="good"
                source="hdm"
                onClick={() => setActiveDrilldown('care')}
              />
            </div>
          </AccordionSection>
        )}

        {/* EMR Status Section */}
        {isSectionVisible('emr') && (
          <AccordionSection
            sectionId="emr"
            title="EMR Status"
            icon={sectionIcons.emr}
          >
            <div className="flex flex-wrap gap-3 sm:gap-4 pt-2">
              <KPITile
                title="EMR Status"
                value={viewModel?.emr?.is_connected ? 'Connected' : 'Not Connected'}
                subtitle={viewModel?.emr?.provider || 'Click to connect'}
                icon={<FileText className="w-4 h-4" />}
                riskLevel={viewModel?.emr?.is_connected ? 'good' : 'mild'}
                source="emr"
                onClick={() => setActiveDrilldown('emr')}
              />
            </div>
          </AccordionSection>
        )}
      </Accordion>

      {/* Drilldown Dialog */}
      <Dialog open={activeDrilldown !== null} onOpenChange={() => setActiveDrilldown(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {activeDrilldown === 'vitals' && '📊 Vitals Details'}
              {activeDrilldown === 'functional' && '🧠 Functional Health'}
              {activeDrilldown === 'activity' && '🏃 Activity & Lifestyle'}
              {activeDrilldown === 'symptoms' && '🩺 Symptom Log'}
              {activeDrilldown === 'care' && '📅 Care Management'}
              {activeDrilldown === 'biomarkers' && '🧪 Biomarkers'}
              {activeDrilldown === 'emr' && '🏥 EMR Integration'}
            </DialogTitle>
          </DialogHeader>
          
          {activeDrilldown === 'vitals' && (
            <VitalsPanel
              vitals={viewModel?.vitals || null}
              vitalsHistory={viewModel?.vitals_history || []}
              predictions={viewModel?.predictions}
              emrLabResults={viewModel?.emr?.lab_results}
            />
          )}
          {activeDrilldown === 'functional' && (
            <FunctionalHealthPanel functionalHealth={viewModel?.functional_health || null} />
          )}
          {activeDrilldown === 'activity' && (
            <ActivityPanel
              activity={viewModel?.activity || null}
              activityHistory={viewModel?.activity_history || []}
            />
          )}
          {activeDrilldown === 'symptoms' && (
            <SymptomsPanel symptoms={viewModel?.symptoms || []} />
          )}
          {activeDrilldown === 'care' && (
            <CarePanel
              appointments={viewModel?.appointments || []}
              medications={viewModel?.medications || []}
            />
          )}
          {activeDrilldown === 'emr' && (
            <EMRPanel
              emr={viewModel?.emr || null}
              onRefresh={handleEMRRefresh}
              refreshing={emrRefreshing}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
