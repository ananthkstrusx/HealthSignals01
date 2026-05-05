import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Brain, Zap, Activity, Eye } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { SeniorCareSecondaryNav } from './SeniorCarePanelNavigator';
import { SeniorCareTileNavigator } from '../components/SeniorCareTileNavigator';
import { useSeniorCarePanels } from '../context/useSeniorCarePanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';
// Legacy VitalFusion pipeline removed - AcuVital One handles all scan processing
import { SeniorCareModeSwitcher } from '../components/SeniorCareModeSwitcher';
import type { SeniorCareTileId } from '../types/SeniorCareTileTypes';

// Panel imports
import { EnhancedOverviewPanel } from '../panels/EnhancedOverviewPanel';
import { EnhancedSignalQualityPanel } from '../panels/EnhancedSignalQualityPanel';
import { VitalsPanel } from '../panels/VitalsPanel';
import { MetabolicPanel } from '../panels/MetabolicPanel';
import { PipelinePanel } from '../panels/PipelinePanel';
import { SeniorViewPanel } from '../panels/SeniorViewPanel';
import { HealthHistoryPanel } from '../panels/HealthHistoryPanel';
import { SeniorConsentPanel } from '../panels/SeniorConsentPanel';
import { FamilyViewPanel } from '../panels/FamilyViewPanel';
import { CaregiverViewPanel } from '../panels/CaregiverViewPanel';
import { TwinSpherePanel } from '../panels/TwinSpherePanel';
import { NurseViewPanel } from '../panels/NurseViewPanel';
import { AdminPanel } from '../panels/AdminPanel';
import { CalibrationPanel } from '../panels/CalibrationPanel';
import { AlertsPanel } from '../panels/AlertsPanel';
import { VideoConsultsPanel } from '../panels/VideoConsultsPanel';
import { MLTrainingPanel } from '../panels/MLTrainingPanel';
import { AutoTrainPanel } from '../panels/AutoTrainPanel';
import { SyntheticDataPanel } from '../panels/SyntheticDataPanel';
import { LLMInsightsPanel } from '../panels/LLMInsightsPanel';
import { CameraManagementPanel } from '../panels/CameraManagementPanel';

// Respiratory Dynamics Panel imports
import { RespCapturePanel } from '../panels/respiratory/RespCapturePanel';
import { RespSessionsPanel } from '../panels/respiratory/RespSessionsPanel';
import { RespResultsPanel } from '../panels/respiratory/RespResultsPanel';
import { RespCoughIntelPanel } from '../panels/respiratory/RespCoughIntelPanel';
import { RespIndicesPanel } from '../panels/respiratory/RespIndicesPanel';
import { RespLongitudinalPanel } from '../panels/respiratory/RespLongitudinalPanel';
import { RespSharingPanel } from '../panels/respiratory/RespSharingPanel';
import { RespMLTrainingPanel } from '../panels/respiratory/RespMLTrainingPanel';
import { RespGovernancePanel } from '../panels/respiratory/RespGovernancePanel';
import { RespPhysicianReviewPanel } from '../panels/respiratory/RespPhysicianReviewPanel';

// AI Nudging Panel imports
import { NudgingHubPanel } from '../panels/nudging/NudgingHubPanel';
import { SpecializedAgentsPanel } from '../panels/nudging/SpecializedAgentsPanel';
import { GraceLinkPanel } from '../panels/nudging/GraceLinkPanel';
import { CompliancePanel } from '../panels/nudging/CompliancePanel';
import { HistoryPanel } from '../panels/nudging/HistoryPanel';
import { FoggPanel } from '../panels/nudging/FoggPanel';
import { RewardsPanel } from '../panels/nudging/RewardsPanel';

// Caregiver Admin Panel imports
import { ConsentManagerPanel } from '../panels/caregiver/ConsentManagerPanel';
import { PendingConsentsPanel } from '../panels/caregiver/PendingConsentsPanel';
import { AuditLogPanel } from '../panels/caregiver/AuditLogPanel';
import { ConsentCenterPanel } from '../panels/caregiver/ConsentCenterPanel';

// Caregiver Management Panel imports
import { SeniorEnrollmentPanel } from '../panels/caregiver/SeniorEnrollmentPanel';
import { BulkUploadPanel } from '../panels/caregiver/BulkUploadPanel';
import { EnrolledSeniorsPanel } from '../panels/caregiver/EnrolledSeniorsPanel';
import { ActiveSeniorsPanel } from '../panels/caregiver/ActiveSeniorsPanel';
import { FamilyApprovalsPanel } from '../panels/caregiver/FamilyApprovalsPanel';
import { CareTeamPanel } from '../panels/caregiver/CareTeamPanel';
import { MessagingPanel } from '../panels/caregiver/MessagingPanel';

// Embedded module panels
import { AcuVitalOneEmbeddedPanel } from '../panels/AcuVitalOneEmbeddedPanel';
import { PhysioTraceEmbeddedPanel } from '../panels/PhysioTraceEmbeddedPanel';
import { NeuroCognitivePanel } from '../panels/NeuroCognitivePanel';

// Lazy-loaded modules
const CPHIPatientDashboard = React.lazy(() => import('@/components/cphi/CPHIPatientDashboard'));
const ConsentDashboard = React.lazy(() => import('@/components/consent/ConsentDashboard').then(m => ({ default: m.ConsentDashboard })));
const modeLabels = {
  patient: 'Patient View',
  clinician: 'Clinician View',
  admin: 'Admin View'
};

export function SeniorCarePanelLayout() {
  const [searchParams] = useSearchParams();
  const isNudgingOnly = searchParams.get('mode') === 'nudging';

  const { 
    activePanel, 
    isLoading, 
    isSuperUser,
    isPhysician,
    isSeniorOrPatient,
    isFamilyMember,
    isNurse,
    canAccessCameraManagement,
    canAccessAlerts,
    userId,
    viewMode,
    setViewMode,
    effectiveIsSuperUser
  } = useSeniorCarePanels();

  // Tile navigation state - collapsed by default
  const [selectedTile, setSelectedTile] = useState<SeniorCareTileId | null>(null);

  if (isLoading) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <LoadingState message="Loading Senior Care Hub..." />
      </div>
    );
  }

  // Determine if we should show accordion navigation (non-tile panels)
  const isTwinSpherePanel = activePanel === 'twinsphere';
  const isAccordionPanel = !['overview', 'scan', 'signal-quality', 'acuvital-one', 'physiotrace', 'cphi', 'consent', 'neurocognitive'].includes(activePanel);

  const renderActivePanel = () => {
    switch (activePanel) {
      // AcuVital One panels - handled by tile navigation
      case 'overview':
      case 'scan':
      case 'signal-quality':
        return null; // Tiles handle these
      case 'vitals':
        return <VitalsPanel />;
      case 'metabolic':
        return <MetabolicPanel />;
      case 'pipeline':
        return <PipelinePanel />;
      // Senior Care panels
      case 'senior-view':
        return isSeniorOrPatient ? <SeniorViewPanel /> : <CaregiverViewPanel />;
      case 'health-history':
        return isSeniorOrPatient ? <HealthHistoryPanel /> : <CaregiverViewPanel />;
      case 'senior-consent':
        return isSeniorOrPatient ? <SeniorConsentPanel /> : <CaregiverViewPanel />;
      case 'family-view':
        return isFamilyMember ? <FamilyViewPanel /> : <CaregiverViewPanel />;
      // Care Management panels
      case 'caregiver-view':
        return isPhysician ? <CaregiverViewPanel /> : <NurseViewPanel />;
      case 'twinsphere':
        return <TwinSpherePanel />;
      case 'nurse-view':
        return isNurse ? <NurseViewPanel /> : <CaregiverViewPanel />;
      case 'admin-panel':
        return isSuperUser ? <AdminPanel /> : <CaregiverViewPanel />;
      case 'calibration':
        return isSuperUser ? <CalibrationPanel /> : <CaregiverViewPanel />;
      case 'alerts':
        return canAccessAlerts ? <AlertsPanel /> : <CaregiverViewPanel />;
      case 'video-consults':
        return (isPhysician || isNurse) ? <VideoConsultsPanel /> : <CaregiverViewPanel />;
      
      // Respiratory Dynamics - Patient panels
      case 'resp-capture':
        return <RespCapturePanel />;
      case 'resp-sessions':
        return <RespSessionsPanel />;
      case 'resp-results':
        return <RespResultsPanel />;
      
      // Respiratory Dynamics - Caregiver panels
      case 'resp-cough-intel':
        return (isPhysician || isNurse || isSuperUser) ? <RespCoughIntelPanel /> : <SeniorViewPanel />;
      case 'resp-indices':
        return (isPhysician || isNurse || isSuperUser) ? <RespIndicesPanel /> : <SeniorViewPanel />;
      case 'resp-longitudinal':
        return (isPhysician || isNurse || isSuperUser) ? <RespLongitudinalPanel /> : <SeniorViewPanel />;
      case 'resp-sharing':
        return (isPhysician || isNurse || isSuperUser) ? <RespSharingPanel /> : <SeniorViewPanel />;
      
      // Respiratory Dynamics - Physician Review
      case 'resp-physician-review':
        return (isPhysician || isSuperUser) ? <RespPhysicianReviewPanel /> : <SeniorViewPanel />;
      
      // Respiratory Dynamics - Super User panels
      case 'resp-ml-training':
        return isSuperUser ? <RespMLTrainingPanel /> : <SeniorViewPanel />;
      case 'resp-governance':
        return isSuperUser ? <RespGovernancePanel /> : <SeniorViewPanel />;
      
      // Super User panels
      case 'ml-training':
        return isSuperUser ? <MLTrainingPanel /> : <SeniorViewPanel />;
      case 'auto-train':
        return isSuperUser ? <AutoTrainPanel /> : <SeniorViewPanel />;
      case 'synthetic-data':
        return isSuperUser ? <SyntheticDataPanel /> : <SeniorViewPanel />;
      case 'llm-insights':
        return isSuperUser ? <LLMInsightsPanel /> : <SeniorViewPanel />;
      // Camera Management
      case 'camera-management':
        return canAccessCameraManagement ? <CameraManagementPanel /> : <SeniorViewPanel />;
      
      // AI Nudging & Behavioral panels
      case 'nudging-hub':
        return <NudgingHubPanel />;
      case 'nudging-specialized':
        return <SpecializedAgentsPanel />;
      case 'nudging-gracelink':
        return isSuperUser ? <GraceLinkPanel /> : <SpecializedAgentsPanel />;
      case 'nudging-compliance':
        return <CompliancePanel />;
      case 'nudging-history':
        return <HistoryPanel />;
      case 'nudging-fogg':
        return isSuperUser ? <FoggPanel /> : <SpecializedAgentsPanel />;
      case 'nudging-rewards':
        return isSuperUser ? <RewardsPanel /> : <SpecializedAgentsPanel />;
      
      // Caregiver Admin panels
      case 'caregiver-consent-manager':
        return (isPhysician || isSuperUser) ? <ConsentManagerPanel /> : <CaregiverViewPanel />;
      case 'caregiver-pending-consents':
        return (isPhysician || isSuperUser) ? <PendingConsentsPanel /> : <CaregiverViewPanel />;
      case 'caregiver-audit-log':
        return (isPhysician || isSuperUser) ? <AuditLogPanel /> : <CaregiverViewPanel />;
      case 'caregiver-consent-center':
        return (isPhysician || isSuperUser) ? <ConsentCenterPanel /> : <CaregiverViewPanel />;
      
      // Caregiver Management panels
      case 'caregiver-enrollment':
        return (isPhysician || isSuperUser) ? <SeniorEnrollmentPanel /> : <CaregiverViewPanel />;
      case 'caregiver-bulk-upload':
        return (isPhysician || isSuperUser) ? <BulkUploadPanel /> : <CaregiverViewPanel />;
      case 'caregiver-enrolled-list':
        return (isPhysician || isSuperUser) ? <EnrolledSeniorsPanel /> : <CaregiverViewPanel />;
      case 'caregiver-active-list':
        return (isPhysician || isSuperUser) ? <ActiveSeniorsPanel /> : <CaregiverViewPanel />;
      case 'caregiver-family-approvals':
        return (isPhysician || isSuperUser) ? <FamilyApprovalsPanel /> : <CaregiverViewPanel />;
      case 'caregiver-care-team':
        return (isPhysician || isSuperUser) ? <CareTeamPanel /> : <CaregiverViewPanel />;
      case 'caregiver-messaging':
        return (isPhysician || isSuperUser) ? <MessagingPanel /> : <CaregiverViewPanel />;
      
      // Embedded modules
      case 'acuvital-one':
        return <AcuVitalOneEmbeddedPanel />;
      case 'physiotrace':
        return (isSuperUser || isPhysician || isSeniorOrPatient) ? <PhysioTraceEmbeddedPanel /> : <SeniorViewPanel />;
      case 'neurocognitive':
        return <NeuroCognitivePanel />;
      
      default:
        return null;
    }
  };

  // Render tile content based on selected tile
  const renderTileContent = () => {
    switch (selectedTile) {
      case 'overview':
        return (
          <div className="space-y-6">
            <EnhancedOverviewPanel userId={userId} />
            <TwinSpherePanel />
          </div>
        );
      case 'signal':
        return <EnhancedSignalQualityPanel userId={userId} />;
      case 'acuvital-one':
        return <AcuVitalOneEmbeddedPanel />;
      case 'physiotrace':
        return <PhysioTraceEmbeddedPanel />;
      case 'cphi':
        return (
          <React.Suspense fallback={<div className="flex justify-center py-12 text-muted-foreground">Loading CPHI module...</div>}>
            <CPHIPatientDashboard />
          </React.Suspense>
        );
      case 'consent':
        return (
          <React.Suspense fallback={<div className="flex justify-center py-12 text-muted-foreground">Loading Consent Center...</div>}>
            <ConsentDashboard />
          </React.Suspense>
        );
      case 'neurocognitive':
        return <NeuroCognitivePanel />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-united-navy">
              {isNudgingOnly ? 'AI Nudging & Behavioral' : 'Forecura Senior Care Hub'}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-2">
              {isNudgingOnly
                ? 'AI-driven nudging, behavioral insights, and compliance tracking'
                : 'Comprehensive health monitoring and care coordination for seniors'}
            </p>
          </div>
          {!isNudgingOnly && (
            <div className="flex flex-wrap items-center gap-2">
              {isSuperUser && (
                <SeniorCareModeSwitcher
                  currentMode={viewMode}
                  onModeChange={setViewMode}
                  isSuperUser={isSuperUser}
                  isPhysician={isPhysician}
                />
              )}
              {isSuperUser && viewMode !== 'admin' && (
                <Badge variant="outline" className="text-xs bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-600">
                  <Eye className="w-3 h-3 mr-1" />
                  Simulating {modeLabels[viewMode]}
                </Badge>
              )}
              <Badge variant="outline" className="text-sm px-3 py-1 border-united-gold text-united-navy">
                <Brain className="w-4 h-4 mr-2" />
                Forecura AI
              </Badge>
              <Badge className="text-sm px-3 py-1 bg-united-gold text-united-navy">
                <Zap className="w-4 h-4 mr-2" />
                Prod
              </Badge>
            </div>
          )}
        </div>

        {/* Info Banner — hidden in nudging-only mode */}
        {!isNudgingOnly && (
          <Card className="border-united-gold/30 bg-united-blue-muted/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Activity className="h-6 w-6 text-united-gold" />
                <div>
                  <h3 className="font-semibold text-united-navy">Integrated Health Intelligence + Respiratory Dynamics</h3>
                  <p className="text-sm text-muted-foreground">
                    Complete biomarker analysis, respiratory intelligence with FRDE™, ML training, and comprehensive health insights
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tile Navigation — hidden in nudging-only mode */}
        {!isNudgingOnly && (
          <SeniorCareTileNavigator 
            selectedTile={selectedTile} 
            onTileSelect={setSelectedTile}
            isSuperUser={isSuperUser}
          />
        )}

        {/* Tile Content — hidden in nudging-only mode */}
        {!isNudgingOnly && selectedTile && (
          <div className="animate-fade-in">
            {renderTileContent()}
          </div>
        )}
        
        {/* Secondary Navigation */}
        {(!selectedTile || isNudgingOnly) && (
          <SeniorCareSecondaryNav visibleGroupIds={isNudgingOnly ? ['ai-nudging'] : undefined} />
        )}

        {/* TwinSphere Dashboard */}
        {!isNudgingOnly && !selectedTile && isTwinSpherePanel && (
          <div className="animate-fade-in">
            {renderActivePanel()}
          </div>
        )}

        {/* Panel Content */}
        {(!selectedTile || isNudgingOnly) && isAccordionPanel && !isTwinSpherePanel && (
          <div className="min-h-[400px] animate-fade-in">
            {renderActivePanel()}
          </div>
        )}
      </div>
    </div>
  );
}
