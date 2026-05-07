import { useEffect } from 'react';
import { BrowserRouter, HashRouter, Route, Routes, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from '@/contexts/AuthContext';
import { ProfileProvider } from '@/contexts/ProfileContext';
import { RegionalProvider } from '@/contexts/RegionalContext';
import { AutoHidePanelProvider } from '@/contexts/AutoHidePanelContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { MobileWrapper } from '@/components/mobile/MobileWrapper';
import { initializeCapacitor } from '@/utils/capacitor-init';
import { BiometricEnrollmentPrompt } from '@/components/auth/BiometricEnrollmentPrompt';
import { Capacitor } from '@capacitor/core';
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const ASD360Page = lazy(() => import('@/pages/ai/asd-360/ASD360Page'));
const AIBVMPanels = lazy(() => import('@/pages/ai/aibvm'));
const WoundCapturePage = lazy(() => import('@/pages/WoundCapturePage'));
const WoundSessionPage = lazy(() => import('@/pages/WoundSessionPage'));
const WoundTrendsPage = lazy(() => import('@/pages/WoundTrendsPage'));
const HealthDataDashboard = lazy(() => import('@/pages/health-vault/HealthDataDashboard'));
const DeviceDataPage = lazy(() => import('@/pages/health-vault/DeviceDataPage'));
const WearableDataPage = lazy(() => import('@/pages/health-vault/WearableDataPage'));
const AppleHealthPage = lazy(() => import('@/pages/interop/AppleHealthPage'));
const GoogleHealthPage = lazy(() => import('@/pages/interop/GoogleHealthPage'));
const OuraRingPage = lazy(() => import('@/pages/interop/OuraRingPage'));
const PermissionsDashboard = lazy(() => import('@/pages/PermissionsDashboard'));
const ConsentPage = lazy(() => import('@/pages/ConsentPage'));
const SecurityAdminPage = lazy(() => import('@/pages/SecurityAdminPage'));
const AccountSecurityPage = lazy(() => import('@/pages/AccountSecurityPage'));
const ProviderEmployerDashboard = lazy(() => import('@/pages/ProviderEmployerDashboard'));
const AIDeploymentsPage = lazy(() => import('@/pages/admin/AIDeploymentsPage'));
const QATwinPage = lazy(() => import('@/pages/admin/QATwinPage'));
const TenantDeploymentOrchestratorPage = lazy(() => import('@/pages/admin/TenantDeploymentOrchestratorPage'));
const UnauthorizedPage = lazy(() => import('@/pages/UnauthorizedPage'));
const NotificationInboxPage = lazy(() => import('@/pages/NotificationInboxPage'));
const ForecuraMonitoringPage = lazy(() => import('@/pages/monitoring/ForecuraMonitoringPage'));
const DigitalTwinPage = lazy(() => import('@/pages/monitoring/DigitalTwinPage'));
const InsightsPage = lazy(() => import('@/pages/monitoring/InsightsPage'));
const ValidationDashboard = lazy(() => import('@/pages/monitoring/ValidationDashboard'));
const AIServicesValidationPage = lazy(() => import('@/pages/monitoring/AIServicesValidationPage'));
const PatientAdmissionsPage = lazy(() => import('@/pages/monitoring/PatientAdmissionsPage'));
const PatientDashboard = lazy(() => import('@/pages/monitoring/PatientDashboard'));
const MonitoringConsentPage = lazy(() => import('@/pages/monitoring/MonitoringConsentPage'));
const IntegrationHubPage = lazy(() => import('@/pages/monitoring/IntegrationHubPage'));
const EMSTelemetryPage = lazy(() => import('@/pages/monitoring/EMSTelemetryPage'));
const NurseStationPage = lazy(() => import('@/pages/monitoring/NurseStationPage'));
const CommandCenterPage = lazy(() => import('@/pages/monitoring/CommandCenterPage'));
const ECGAnalysisPage = lazy(() => import('@/pages/monitoring/ECGAnalysisPage'));
const CareTeamPage = lazy(() => import('@/pages/monitoring/CareTeamPage'));
const DeviceCatalogPage = lazy(() => import('@/pages/monitoring/DeviceCatalogPage'));
const TwinSpherePage = lazy(() => import('@/pages/ai/twinsphere/TwinSpherePage'));
const TwinSphereCTMPage = lazy(() => import('@/pages/TwinSphereCTMPage'));
const AIBiomarkersPanels = lazy(() => import('@/pages/ai/biomarkers/AIBiomarkersPanels'));
const PTIPage = lazy(() => import('@/pages/pti/PTIPage'));
const ClinicalOversightPage = lazy(() => import('@/pages/vital-signals/ClinicalOversightPage'));
const HealthAIGovernancePage = lazy(() => import('@/pages/governance/HealthAIGovernancePage'));
const CPHIDashboardPage = lazy(() => import('@/pages/cphi/CPHIDashboardPage'));
const AcuRhythmPage = lazy(() => import('@/pages/acurhythm/AcuRhythmPage'));
const NeuroCognitivePage = lazy(() => import('@/pages/NeuroCognitivePage'));
const ScreeningDashboardPage = lazy(() => import('@/pages/screening/ScreeningDashboardPage'));
const HealthLensPage = lazy(() => import('@/pages/HealthLensPage'));
const HealthLensClinicianPage = lazy(() => import('@/pages/HealthLensClinicianPage'));
const HealthLensOrgAdminPage = lazy(() => import('@/pages/HealthLensOrgAdminPage'));
const HealthLensSeniorPage = lazy(() => import('@/pages/HealthLensSeniorPage'));
const HealthLensFamilyPage = lazy(() => import('@/pages/HealthLensFamilyPage'));

// App version for cache busting on iOS - increment on each significant deploy
const APP_VERSION = '2.0.3';

// Force clear VitalFusion caches when app version changes (fixes static values on iOS)
function clearCachesOnVersionChange() {
  const storedVersion = localStorage.getItem('forecura_app_version');
  const isNative = Capacitor.isNativePlatform();
  
  if (storedVersion !== APP_VERSION) {
    console.log(`🔄 App version changed: ${storedVersion} → ${APP_VERSION}, clearing ALL caches...`);
    
    // AGGRESSIVE: Clear ALL VitalFusion/scan related caches
    const keysToRemove = Object.keys(localStorage).filter(key => 
      key.includes('vitalfusion') || 
      key.includes('scan') || 
      key.includes('pipeline') ||
      key.includes('rppg')
    );
    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
      console.log(`🗑️ Removed cache: ${key}`);
    });
    
    // Store new version
    localStorage.setItem('forecura_app_version', APP_VERSION);
    
    // For native apps, force reload to get fresh web content
    if (isNative && !sessionStorage.getItem(`cache-bust-${APP_VERSION}`)) {
      sessionStorage.setItem(`cache-bust-${APP_VERSION}`, 'done');
      console.log('📱 Native app detected - forcing reload for fresh content');
      window.location.reload();
    }
  }
}

// Run cache clear immediately on module load
clearCachesOnVersionChange();
import Index from '@/pages/Index';
import HealthData from '@/pages/HealthData';
import MicrosoftCallback from '@/pages/auth/MicrosoftCallback';
import ForgotPassword from '@/pages/auth/ForgotPassword';
import ResetPassword from '@/pages/auth/ResetPassword';
import { ForecuraSeniorCareHubPanels } from '@/pages/senior-care';
import AIBiomarkersProtected from '@/pages/ai/AIBiomarkersProtected';
import { AIBiomarkersMultiPanels } from '@/pages/ai/biomarkers-multi';
import AICognitive from '@/pages/ai/AICognitive';
import AIDermatology from '@/pages/ai/AIDermatology';
import AIDocumentIntelligence from '@/pages/ai/AIDocumentIntelligence';
import { AIECGPanels } from '@/pages/ai/ecg';
import AIImaging from '@/pages/ai/AIImaging';
import AILifestyle from '@/pages/ai/AILifestyle';
import AINudgingRewards from '@/pages/ai/AINudgingRewards';
import AISymptoms from '@/pages/ai/AISymptoms';
import AIAvatar from '@/pages/ai/AIAvatar';
import ForecuraAvatarExperience from '@/pages/ai/ForecuraAvatarExperience';
import AICardioBioAge from '@/pages/ai/AICardioBioAge';
import AIWellBeingScore from '@/pages/ai/AIWellBeingScore';
import DiseaseProgression from '@/pages/ai/DiseaseProgression';
// Legacy VitalFusion pages removed
import AINeuroPsychiatry from '@/pages/ai/AINeuroPsychiatry';
import AIEyeAnalysis from '@/pages/AIEyeAnalysis';
import AICancerIntelligence from '@/pages/ai/AICancerIntelligence';
import AIGenomics from '@/pages/ai/AIGenomics';
import AIOpticalAnthropometry from '@/pages/AIOpticalAnthropometry';
import AIWoundManagement from '@/pages/AIWoundManagement';
import ClinicalData from '@/pages/health-vault/ClinicalData';
import DiagnosticData from '@/pages/health-vault/DiagnosticData';
import FamilyHistoryData from '@/pages/health-vault/FamilyHistoryData';
import MedicationTreatmentData from '@/pages/health-vault/MedicationTreatmentData';
import SocialHistoryData from '@/pages/health-vault/SocialHistoryData';
import AICardiovascularIntelligence from '@/pages/health-vault/AICardiovascularIntelligence';
// VitalFusionHistoryPage removed
import Members from '@/pages/org/Members';
import { OrganizationSettings } from '@/pages/org/OrganizationSettings';
import { NotificationsManager } from '@/pages/org/NotificationsManager';
import Notifications from '@/pages/org/Notifications';
import AuditLogs from '@/pages/org/AuditLogs';
import MultiTenant from '@/pages/org/MultiTenant';
import AICrewHealth from '@/pages/org/AICrewHealth';
import AIRespiratoryDynamics from '@/pages/org/AIRespiratoryDynamics';
import ProfileSettings from '@/pages/settings/ProfileSettings';
import RegionalSettings from '@/pages/settings/RegionalSettings';
import TermsConditions from '@/pages/settings/TermsConditions';
import AccountSettings from '@/pages/settings/AccountSettings';
import EMRIntegrations from '@/pages/interop/emrIntegrations';
import Wearables from '@/pages/interop/wearables';
import VideoTeleconsultation from '@/pages/VideoTeleconsultation';
import Appointments from '@/pages/Appointments';
import Documents from '@/pages/Documents';
import MedicalTeam from '@/pages/MedicalTeam';
import ReportsGenerate from '@/pages/medical-services/ReportsGenerate';
import RBACManagement from '@/pages/RBACManagement';
import ThresholdManagement from '@/pages/ThresholdManagement';
import SubscriptionManagement from '@/pages/SubscriptionManagement';
import PaymentIntegration from '@/pages/PaymentIntegration';
import PaymentSettings from '@/pages/PaymentSettings';
import AdminSettings from '@/pages/AdminSettings';
import SecurityMonitoring from '@/pages/SecurityMonitoring';
import UnlockAccount from '@/pages/UnlockAccount';
import CreateUsersUtil from '@/pages/admin/CreateUsersUtil';
// DeviceCalibration removed (legacy VitalFusion)
import NotFound from '@/pages/NotFound';
import ITSMSupport from '@/pages/ITSMSupport';
import BedsideLiveView from '@/pages/monitoring/BedsideLiveView';
import DeviceRegistry from '@/pages/monitoring/DeviceRegistry';
import AlertsMonitoring from '@/pages/monitoring/AlertsMonitoring';
import { DailyMonitoringFlow } from '@/pages/monitoring/mobile/DailyMonitoringFlow';
import { InsightSummary } from '@/pages/monitoring/mobile/InsightSummary';
// VitalFusionAIDev removed
import PrivacyPolicy from '@/pages/PrivacyPolicy';
import RpmCcmServices from '@/pages/services/RpmCcmServices';
import ForecuraTeamsIntegration from '@/pages/services/ForecuraTeamsIntegration';
import SeniorCareHub from '@/pages/SeniorCareHub';
import MFARequired from '@/pages/MFARequired';
import { AcuVitalOnePage } from '@/pages/vital-signals';
import { PatientProfileTiles } from '@/pages/vital-signals/PatientProfileTiles';
import { SuperUserRoute } from '@/components/auth/SuperUserRoute';
import { MedicalProviderRoute } from '@/components/auth/MedicalProviderRoute';
import { SecureRoute } from '@/components/security/SecureRoute';

const queryClient = new QueryClient();

function App() {
  // Initialize Capacitor after React has mounted
  useEffect(() => {
    initializeCapacitor();
  }, []);

  // Choose router based on domain to avoid server 404s on custom domains
  const useHash = typeof window !== 'undefined' && window.location.hostname.endsWith('forecura.ai');
  const RouterComponent = useHash ? HashRouter : BrowserRouter;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <AuthProvider>
            <ProfileProvider>
              <RegionalProvider>
                <AutoHidePanelProvider>
                  <MobileWrapper>
                  <RouterComponent>
                  <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/login" element={<Index />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/auth/microsoft/callback" element={<MicrosoftCallback />} />
                  
                  {/* MFA Required Route - Full-page MFA setup for admins */}
                  <Route path="/mfa-required" element={<MFARequired />} />
                  
                  {/* Protected Routes - wrapped with AppLayout */}
                  <Route path="/dashboard" element={<AppLayout><SecureRoute requireAuth><TwinSpherePage /></SecureRoute></AppLayout>} />
                  <Route path="/account-security" element={<AppLayout><AccountSecurityPage /></AppLayout>} />
                  <Route path="/settings/security" element={<Navigate to="/account-security" replace />} />
                  <Route path="/security" element={<Navigate to="/account-security" replace />} />
                  <Route path="/settings/biometric" element={<Navigate to="/account-security" replace />} />
                  <Route path="/biometric-setup" element={<Navigate to="/account-security" replace />} />
                  <Route path="/senior-care-hub" element={<AppLayout><SecureRoute requiredRole={['patient', 'physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']}><ForecuraSeniorCareHubPanels /></SecureRoute></AppLayout>} />
                  <Route path="/health-data" element={<AppLayout><HealthData /></AppLayout>} />
                  
                  {/* AI Services Routes */}
                  <Route path="/ai/optical-anthropometry" element={<AppLayout><AIOpticalAnthropometry /></AppLayout>} />
                  <Route path="/ai/biomarkers" element={<AppLayout><SecureRoute requireAuth><AIBiomarkersPanels /></SecureRoute></AppLayout>} />
                  <Route path="/ai/biomarkers-multi" element={<AppLayout><SecureRoute requireAuth><AIBiomarkersMultiPanels /></SecureRoute></AppLayout>} />
                  <Route path="/ai/disease-progression" element={<AppLayout><DiseaseProgression /></AppLayout>} />
                  <Route path="/ai/wellbeing-score" element={<AppLayout><AIWellBeingScore /></AppLayout>} />
                  <Route path="/ai/document-intelligence" element={<AppLayout><AIDocumentIntelligence /></AppLayout>} />
                  <Route path="/ai/imaging" element={<AppLayout><AIImaging /></AppLayout>} />
                  <Route path="/ai/ecg" element={<AppLayout><SuperUserRoute><AIECGPanels /></SuperUserRoute></AppLayout>} />
                  <Route path="/ai/cognitive" element={<AppLayout><AICognitive /></AppLayout>} />
                  <Route path="/ai/dermatology" element={<AppLayout><AIDermatology /></AppLayout>} />
                  <Route path="/ai/symptoms" element={<AppLayout><AISymptoms /></AppLayout>} />
                  <Route path="/ai/lifestyle" element={<AppLayout><AILifestyle /></AppLayout>} />
                  <Route path="/ai/nudging-rewards" element={<AppLayout><AINudgingRewards /></AppLayout>} />
                  <Route path="/ai/neuro-psychiatry" element={<AppLayout><AINeuroPsychiatry /></AppLayout>} />
                  <Route path="/ai/eye-analysis" element={<AppLayout><AIEyeAnalysis /></AppLayout>} />
                  <Route path="/ai/cancer-intelligence" element={<AppLayout><AICancerIntelligence /></AppLayout>} />
                   <Route path="/ai/asd-360" element={<AppLayout><ASD360Page /></AppLayout>} />
                    <Route path="/ai/genomics" element={<AppLayout><AIGenomics /></AppLayout>} />
                    <Route path="/ai/cardio-bio-age" element={<AppLayout><AICardioBioAge /></AppLayout>} />
                    {/* Legacy VitalFusion routes - all redirect to AcuVital One */}
                    <Route path="/ai/vitalfusion" element={<Navigate to="/vital-signals/acuvital-one" replace />} />
                    <Route path="/ai/vitalfusion/history" element={<Navigate to="/vital-signals/acuvital-one" replace />} />
                    <Route path="/ai/vitalfusion-prod" element={<Navigate to="/vital-signals/acuvital-one" replace />} />
                    <Route path="/ai/vitalfusion-prod/history" element={<Navigate to="/vital-signals/acuvital-one" replace />} />
                    <Route path="/ai/acuvital-multi" element={<Navigate to="/vital-signals/acuvital-one" replace />} />
                    <Route path="/ai/vitalfusion-multi" element={<Navigate to="/vital-signals/acuvital-one" replace />} />
                    <Route path="/ai/vitalfusion/calibration" element={<Navigate to="/vital-signals/acuvital-one" replace />} />
                    <Route path="/ai/vitalfusion-dev-new" element={<Navigate to="/vital-signals/acuvital-one" replace />} />
                    <Route path="/ai/avatar" element={<AppLayout><AIAvatar /></AppLayout>} />
                   <Route path="/ai/forecura-avatar" element={<AppLayout><ForecuraAvatarExperience /></AppLayout>} />
                   <Route path="/aibvm" element={<AppLayout><SecureRoute requiredRole={['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']}><AIBVMPanels /></SecureRoute></AppLayout>} />
                   <Route path="/ai-wound-management" element={<AppLayout><MedicalProviderRoute><AIWoundManagement /></MedicalProviderRoute></AppLayout>} />
                   <Route path="/wound-management/capture" element={<AppLayout><MedicalProviderRoute><WoundCapturePage /></MedicalProviderRoute></AppLayout>} />
                   <Route path="/wound-management/session/:sessionId" element={<AppLayout><MedicalProviderRoute><WoundSessionPage /></MedicalProviderRoute></AppLayout>} />
                   <Route path="/wound-management/trends/:sessionId" element={<AppLayout><MedicalProviderRoute><WoundTrendsPage /></MedicalProviderRoute></AppLayout>} />
                   <Route path="/ai/twinsphere" element={<AppLayout><SuperUserRoute><TwinSpherePage /></SuperUserRoute></AppLayout>} />
                   <Route path="/ai/twinsphere-ctm" element={<AppLayout><SuperUserRoute><TwinSphereCTMPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/ai/biomarkers-panels" element={<AppLayout><SecureRoute requireAuth><AIBiomarkersPanels /></SecureRoute></AppLayout>} />
                   
                   {/* Vital Signals Routes - AcuVital One - Accessible to Patient, Physician, Nurse, Admins */}
                   <Route path="/vital-signals/acuvital-one" element={<AppLayout><SecureRoute requireAuth><AcuVitalOnePage /></SecureRoute></AppLayout>} />
                   <Route path="/vital-signals/profile" element={<AppLayout><SecureRoute requireAuth><PatientProfileTiles /></SecureRoute></AppLayout>} />
                   <Route path="/vital-signals/acurhythm" element={<AppLayout><SecureRoute requireAuth><AcuRhythmPage /></SecureRoute></AppLayout>} />
                   <Route path="/vital-signals/calibration" element={<Navigate to="/vital-signals/acuvital-one" replace />} />
                   
                    {/* PhysioTrace™ - Accessible to super_user, physician, patient */}
                     <Route path="/pti" element={<AppLayout><SecureRoute requiredRole={['super_user', 'physician', 'patient']}><PTIPage /></SecureRoute></AppLayout>} />
                     {/* Clinical Oversight Agent — Super User Only */}
                      <Route path="/vital-signals/clinical-oversight" element={<AppLayout><SuperUserRoute><ClinicalOversightPage /></SuperUserRoute></AppLayout>} />
                       {/* CPHI — Computational Preventive Health Intelligence */}
                        <Route path="/vital-signals/cphi" element={<AppLayout><SecureRoute requireAuth><CPHIDashboardPage /></SecureRoute></AppLayout>} />
                        {/* NeuroCognitive Engine — Brain-aligned cognitive intelligence */}
                        <Route path="/vital-signals/neurocognitive" element={<AppLayout><SecureRoute requireAuth><NeuroCognitivePage /></SecureRoute></AppLayout>} />
                       {/* Screening Dashboard — Medical Staff */}
                       <Route path="/vital-signals/screening-dashboard" element={<AppLayout><SecureRoute requiredRole={['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']}><ScreeningDashboardPage /></SecureRoute></AppLayout>} />

                       {/* HealthLens — Patient health intelligence dashboard */}
                       <Route path="/healthlens" element={<AppLayout><SecureRoute requiredRole={['patient', 'super_user']}><HealthLensPage /></SecureRoute></AppLayout>} />
                       <Route path="/healthlens-clinician" element={<AppLayout><SecureRoute requiredRole={['physician', 'nurse', 'pa_admin', 'super_user']}><HealthLensClinicianPage /></SecureRoute></AppLayout>} />
                       <Route path="/healthlens-org-admin" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><HealthLensOrgAdminPage /></SecureRoute></AppLayout>} />
                       <Route path="/healthlens-senior" element={<AppLayout><SecureRoute requiredRole={['senior', 'super_user']}><HealthLensSeniorPage /></SecureRoute></AppLayout>} />
                       <Route path="/healthlens-family" element={<AppLayout><SecureRoute requiredRole={['family_member', 'super_user']}><HealthLensFamilyPage /></SecureRoute></AppLayout>} />

                   {/* Health Vault Routes - Mixed access: Dashboard=super_user, Clinical/Diagnostic/Medications=all users, Wearables/Device=medical staff */}
                  <Route path="/health-vault" element={<AppLayout><SuperUserRoute><HealthDataDashboard /></SuperUserRoute></AppLayout>} />
                  <Route path="/health-vault/clinical" element={<AppLayout><SecureRoute requireAuth><ClinicalData /></SecureRoute></AppLayout>} />
                  <Route path="/health-vault/diagnostic" element={<AppLayout><SecureRoute requireAuth><DiagnosticData /></SecureRoute></AppLayout>} />
                  <Route path="/health-vault/family-history" element={<AppLayout><SecureRoute requireAuth><FamilyHistoryData /></SecureRoute></AppLayout>} />
                  <Route path="/health-vault/medication" element={<AppLayout><SecureRoute requireAuth><MedicationTreatmentData /></SecureRoute></AppLayout>} />
                  <Route path="/health-vault/social-history" element={<AppLayout><SecureRoute requireAuth><SocialHistoryData /></SecureRoute></AppLayout>} />
                  <Route path="/health-vault/device-data" element={<AppLayout><SecureRoute requiredRole={['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']}><DeviceDataPage /></SecureRoute></AppLayout>} />
                   <Route path="/health-vault/wearables-data" element={<AppLayout><SecureRoute requiredRole={['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']}><WearableDataPage /></SecureRoute></AppLayout>} />
                   <Route path="/health-vault/ai-cardiovascular" element={<AppLayout><SuperUserRoute><AICardiovascularIntelligence /></SuperUserRoute></AppLayout>} />
                  
                   {/* Organization Routes - SECURITY: Org Admin and Super User */}
                   <Route path="/org/members" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><Members /></SecureRoute></AppLayout>} />
                   <Route path="/org/settings" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><OrganizationSettings /></SecureRoute></AppLayout>} />
                   <Route path="/org/notifications" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><NotificationsManager /></SecureRoute></AppLayout>} />
                   <Route path="/org/audit-logs" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><AuditLogs /></SecureRoute></AppLayout>} />
                   <Route path="/org/multi-tenant" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><MultiTenant /></SecureRoute></AppLayout>} />
                   <Route path="/org/crew-health" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><AICrewHealth /></SecureRoute></AppLayout>} />
                   <Route path="/org/respiratory-dynamics" element={<AppLayout><SecureRoute requiredRole={['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user']}><AIRespiratoryDynamics /></SecureRoute></AppLayout>} />
                   
                  {/* Settings Routes */}
                  <Route path="/settings/profile" element={<AppLayout><SecureRoute requireAuth><ProfileSettings /></SecureRoute></AppLayout>} />
                  <Route path="/settings/regional" element={<AppLayout><SecureRoute requireAuth><RegionalSettings /></SecureRoute></AppLayout>} />
                  <Route path="/settings/terms-conditions" element={<AppLayout><SecureRoute requireAuth><TermsConditions /></SecureRoute></AppLayout>} />
                  <Route path="/settings/account" element={<AppLayout><AccountSettings /></AppLayout>} />
                  {/* Redirect legacy path to Account Security */}
                  <Route path="/settings/security" element={<Navigate to="/account-security" replace />} />
                  
                  {/* Interoperability Routes - SECURITY: Org Admin and Super User */}
                  <Route path="/interop/integrations" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><EMRIntegrations /></SecureRoute></AppLayout>} />
                  <Route path="/interop/sync" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><EMRIntegrations /></SecureRoute></AppLayout>} />
                  <Route path="/interop/wearables" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><Wearables /></SecureRoute></AppLayout>} />
                  <Route path="/interop/apple-health" element={<AppLayout><AppleHealthPage /></AppLayout>} />
                  <Route path="/interop/google-health" element={<AppLayout><GoogleHealthPage /></AppLayout>} />
                  <Route path="/interop/oura-ring" element={<AppLayout><OuraRingPage /></AppLayout>} />
                  
                  {/* Service Routes */}
                  <Route path="/services/telemedicine" element={<AppLayout><VideoTeleconsultation /></AppLayout>} />
                  {/* Forecura-Teams Integration */}
                  <Route path="/services/forecura-teams" element={<AppLayout><ForecuraTeamsIntegration /></AppLayout>} />
                  <Route path="/services/rpm-ccm" element={<AppLayout><RpmCcmServices /></AppLayout>} />
                  <Route path="/appointments" element={<AppLayout><Appointments /></AppLayout>} />
          <Route path="/documents" element={<AppLayout><Documents /></AppLayout>} />
          <Route path="/medical-team" element={<AppLayout><MedicalTeam /></AppLayout>} />
          <Route path="/senior-care-calls" element={<AppLayout><SeniorCareHub /></AppLayout>} />
          <Route path="/medical-services/reports" element={<AppLayout><ReportsGenerate /></AppLayout>} />
                  {/* Access Management Route - SECURITY: Super User Only */}
                  <Route path="/rbac" element={<AppLayout><SuperUserRoute><RBACManagement /></SuperUserRoute></AppLayout>} />
                  <Route path="/permissions-dashboard" element={<AppLayout><SuperUserRoute><PermissionsDashboard /></SuperUserRoute></AppLayout>} />
                  <Route path="/consent" element={<AppLayout><ConsentPage /></AppLayout>} />
                  <Route path="/thresholds" element={<AppLayout><ThresholdManagement /></AppLayout>} />
                  {/* Payment & Subscription Routes - SECURITY: Org Admin and Super User */}
                  <Route path="/subscriptions" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><SubscriptionManagement /></SecureRoute></AppLayout>} />
                  <Route path="/payment" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><PaymentIntegration /></SecureRoute></AppLayout>} />
                  <Route path="/payment-settings" element={<AppLayout><SecureRoute requiredRole={['org_admin', 'super_user']}><PaymentSettings /></SecureRoute></AppLayout>} />
                   <Route path="/admin" element={<AppLayout><AdminSettings /></AppLayout>} />
                   <Route path="/admin/create-users" element={<AppLayout><SuperUserRoute><CreateUsersUtil /></SuperUserRoute></AppLayout>} />
                   <Route path="/admin/ai-deployments" element={<AppLayout><SuperUserRoute><AIDeploymentsPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/admin/qa-twin" element={<AppLayout><SuperUserRoute><QATwinPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/admin/tenant-deployment" element={<AppLayout><SuperUserRoute><TenantDeploymentOrchestratorPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/security-admin" element={<AppLayout><SecurityAdminPage /></AppLayout>} />
                   <Route path="/security-monitoring" element={<AppLayout><SecurityMonitoring /></AppLayout>} />
                   <Route path="/provider-dashboard" element={<AppLayout><ProviderEmployerDashboard /></AppLayout>} />
                   
                   {/* Account Unlock Route (public) */}
                   <Route path="/unlock-account" element={<UnlockAccount />} />
                   
                   {/* Privacy Policy (public) */}
                   <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  
                   {/* Patient Notification Inbox */}
                   <Route path="/notifications" element={<AppLayout><SecureRoute requireAuth><NotificationInboxPage /></SecureRoute></AppLayout>} />
                   
                   {/* ITSM Support Route - SECURITY: Super User Only */}
                  <Route path="/itsm/support" element={<AppLayout><SuperUserRoute><ITSMSupport /></SuperUserRoute></AppLayout>} />
                   
                   {/* Forecura Monitoring Routes - SECURITY: Super User Only */}
                  <Route path="/monitoring" element={<AppLayout><SuperUserRoute><ForecuraMonitoringPage /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/digital-twin" element={<AppLayout><SuperUserRoute><DigitalTwinPage /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/insights" element={<AppLayout><SuperUserRoute><InsightsPage /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/bedside" element={<AppLayout><SuperUserRoute><BedsideLiveView /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/validations" element={<AppLayout><SuperUserRoute><ValidationDashboard /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/ai-validation" element={<AppLayout><SuperUserRoute><AIServicesValidationPage /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/devices" element={<AppLayout><SuperUserRoute><DeviceRegistry /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/alerts" element={<AppLayout><SuperUserRoute><AlertsMonitoring /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/admissions" element={<AppLayout><SuperUserRoute><PatientAdmissionsPage /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/consent" element={<AppLayout><SuperUserRoute><MonitoringConsentPage /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/patient/:admissionId" element={<AppLayout><SuperUserRoute><PatientDashboard /></SuperUserRoute></AppLayout>} />
                  <Route path="/monitoring/mobile/daily" element={<AppLayout><SuperUserRoute><DailyMonitoringFlow /></SuperUserRoute></AppLayout>} />
                   <Route path="/monitoring/mobile/insights" element={<AppLayout><SuperUserRoute><InsightSummary /></SuperUserRoute></AppLayout>} />
                   <Route path="/monitoring/integration-hub" element={<AppLayout><SuperUserRoute><IntegrationHubPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/monitoring/ems" element={<AppLayout><SuperUserRoute><EMSTelemetryPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/monitoring/nurse-station" element={<AppLayout><SuperUserRoute><NurseStationPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/monitoring/command-center" element={<AppLayout><SuperUserRoute><CommandCenterPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/monitoring/ecg" element={<AppLayout><SuperUserRoute><ECGAnalysisPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/monitoring/care-team" element={<AppLayout><SuperUserRoute><CareTeamPage /></SuperUserRoute></AppLayout>} />
                   <Route path="/monitoring/device-catalog" element={<AppLayout><SuperUserRoute><DeviceCatalogPage /></SuperUserRoute></AppLayout>} />
                  
                   {/* AI Governance Routes — Super User Only */}
                   <Route path="/governance" element={<AppLayout><SuperUserRoute><HealthAIGovernancePage /></SuperUserRoute></AppLayout>} />
                   
                   {/* Error Routes */}
                   <Route path="/unauthorized" element={<UnauthorizedPage />} />
                  <Route path="*" element={<NotFound />} />
                  </Routes>
                  <BiometricEnrollmentPrompt />
                </RouterComponent>
                <Toaster />
              </MobileWrapper>
                </AutoHidePanelProvider>
              </RegionalProvider>
            </ProfileProvider>
        </AuthProvider>
      </TooltipProvider>
    </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
