/**
 * SpectraSense Panel Renderer
 * 
 * Renders Senior Care panel content based on selected panel ID.
 * Same RBAC guards as SeniorCarePanelLayout.
 */

import React from 'react';
import type { SeniorCarePanel } from '@/pages/senior-care/types/SeniorCareState';

// Panel imports
import { VitalsPanel } from '@/pages/senior-care/panels/VitalsPanel';
import { MetabolicPanel } from '@/pages/senior-care/panels/MetabolicPanel';
import { PipelinePanel } from '@/pages/senior-care/panels/PipelinePanel';
import { SeniorViewPanel } from '@/pages/senior-care/panels/SeniorViewPanel';
import { HealthHistoryPanel } from '@/pages/senior-care/panels/HealthHistoryPanel';
import { SeniorConsentPanel } from '@/pages/senior-care/panels/SeniorConsentPanel';
import { FamilyViewPanel } from '@/pages/senior-care/panels/FamilyViewPanel';
import { CaregiverViewPanel } from '@/pages/senior-care/panels/CaregiverViewPanel';
import { TwinSpherePanel } from '@/pages/senior-care/panels/TwinSpherePanel';
import { NurseViewPanel } from '@/pages/senior-care/panels/NurseViewPanel';
import { AdminPanel } from '@/pages/senior-care/panels/AdminPanel';
import { CalibrationPanel } from '@/pages/senior-care/panels/CalibrationPanel';
import { AlertsPanel } from '@/pages/senior-care/panels/AlertsPanel';
import { VideoConsultsPanel } from '@/pages/senior-care/panels/VideoConsultsPanel';
import { MLTrainingPanel } from '@/pages/senior-care/panels/MLTrainingPanel';
import { AutoTrainPanel } from '@/pages/senior-care/panels/AutoTrainPanel';
import { SyntheticDataPanel } from '@/pages/senior-care/panels/SyntheticDataPanel';
import { LLMInsightsPanel } from '@/pages/senior-care/panels/LLMInsightsPanel';
import { CameraManagementPanel } from '@/pages/senior-care/panels/CameraManagementPanel';

// Respiratory
import { RespCapturePanel } from '@/pages/senior-care/panels/respiratory/RespCapturePanel';
import { RespSessionsPanel } from '@/pages/senior-care/panels/respiratory/RespSessionsPanel';
import { RespResultsPanel } from '@/pages/senior-care/panels/respiratory/RespResultsPanel';
import { RespCoughIntelPanel } from '@/pages/senior-care/panels/respiratory/RespCoughIntelPanel';
import { RespIndicesPanel } from '@/pages/senior-care/panels/respiratory/RespIndicesPanel';
import { RespLongitudinalPanel } from '@/pages/senior-care/panels/respiratory/RespLongitudinalPanel';
import { RespSharingPanel } from '@/pages/senior-care/panels/respiratory/RespSharingPanel';
import { RespMLTrainingPanel } from '@/pages/senior-care/panels/respiratory/RespMLTrainingPanel';
import { RespGovernancePanel } from '@/pages/senior-care/panels/respiratory/RespGovernancePanel';
import { RespPhysicianReviewPanel } from '@/pages/senior-care/panels/respiratory/RespPhysicianReviewPanel';

// AI Nudging
import { NudgingHubPanel } from '@/pages/senior-care/panels/nudging/NudgingHubPanel';
import { SpecializedAgentsPanel } from '@/pages/senior-care/panels/nudging/SpecializedAgentsPanel';
import { GraceLinkPanel } from '@/pages/senior-care/panels/nudging/GraceLinkPanel';
import { CompliancePanel } from '@/pages/senior-care/panels/nudging/CompliancePanel';
import { HistoryPanel } from '@/pages/senior-care/panels/nudging/HistoryPanel';
import { FoggPanel } from '@/pages/senior-care/panels/nudging/FoggPanel';
import { RewardsPanel } from '@/pages/senior-care/panels/nudging/RewardsPanel';

// Caregiver Admin
import { ConsentManagerPanel } from '@/pages/senior-care/panels/caregiver/ConsentManagerPanel';
import { PendingConsentsPanel } from '@/pages/senior-care/panels/caregiver/PendingConsentsPanel';
import { AuditLogPanel } from '@/pages/senior-care/panels/caregiver/AuditLogPanel';
import { ConsentCenterPanel } from '@/pages/senior-care/panels/caregiver/ConsentCenterPanel';

// Caregiver Management
import { SeniorEnrollmentPanel } from '@/pages/senior-care/panels/caregiver/SeniorEnrollmentPanel';
import { BulkUploadPanel } from '@/pages/senior-care/panels/caregiver/BulkUploadPanel';
import { EnrolledSeniorsPanel } from '@/pages/senior-care/panels/caregiver/EnrolledSeniorsPanel';
import { ActiveSeniorsPanel } from '@/pages/senior-care/panels/caregiver/ActiveSeniorsPanel';
import { FamilyApprovalsPanel } from '@/pages/senior-care/panels/caregiver/FamilyApprovalsPanel';
import { CareTeamPanel } from '@/pages/senior-care/panels/caregiver/CareTeamPanel';
import { MessagingPanel } from '@/pages/senior-care/panels/caregiver/MessagingPanel';

interface SpectraSensePanelRendererProps {
  activePanel: SeniorCarePanel;
  isSuperUser: boolean;
  isPhysician: boolean;
  isSeniorOrPatient: boolean;
  isFamilyMember: boolean;
  isNurse: boolean;
  canAccessCameraManagement: boolean;
  canAccessAlerts: boolean;
}

export function SpectraSensePanelRenderer({
  activePanel,
  isSuperUser,
  isPhysician,
  isSeniorOrPatient,
  isFamilyMember,
  isNurse,
  canAccessCameraManagement,
  canAccessAlerts,
}: SpectraSensePanelRendererProps) {
  switch (activePanel) {
    case 'vitals':
      return <VitalsPanel />;
    case 'metabolic':
      return <MetabolicPanel />;
    case 'pipeline':
      return <PipelinePanel />;
    case 'senior-view':
      return isSeniorOrPatient ? <SeniorViewPanel /> : <CaregiverViewPanel />;
    case 'health-history':
      return isSeniorOrPatient ? <HealthHistoryPanel /> : <CaregiverViewPanel />;
    case 'senior-consent':
      return isSeniorOrPatient ? <SeniorConsentPanel /> : <CaregiverViewPanel />;
    case 'family-view':
      return isFamilyMember ? <FamilyViewPanel /> : <CaregiverViewPanel />;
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
    
    // Respiratory - Patient
    case 'resp-capture':
      return <RespCapturePanel />;
    case 'resp-sessions':
      return <RespSessionsPanel />;
    case 'resp-results':
      return <RespResultsPanel />;
    
    // Respiratory - Caregiver
    case 'resp-cough-intel':
      return (isPhysician || isNurse || isSuperUser) ? <RespCoughIntelPanel /> : <SeniorViewPanel />;
    case 'resp-indices':
      return (isPhysician || isNurse || isSuperUser) ? <RespIndicesPanel /> : <SeniorViewPanel />;
    case 'resp-longitudinal':
      return (isPhysician || isNurse || isSuperUser) ? <RespLongitudinalPanel /> : <SeniorViewPanel />;
    case 'resp-sharing':
      return (isPhysician || isNurse || isSuperUser) ? <RespSharingPanel /> : <SeniorViewPanel />;
    case 'resp-physician-review':
      return (isPhysician || isSuperUser) ? <RespPhysicianReviewPanel /> : <SeniorViewPanel />;
    
    // Respiratory - Super User
    case 'resp-ml-training':
      return isSuperUser ? <RespMLTrainingPanel /> : <SeniorViewPanel />;
    case 'resp-governance':
      return isSuperUser ? <RespGovernancePanel /> : <SeniorViewPanel />;
    
    // Super User
    case 'ml-training':
      return isSuperUser ? <MLTrainingPanel /> : <SeniorViewPanel />;
    case 'auto-train':
      return isSuperUser ? <AutoTrainPanel /> : <SeniorViewPanel />;
    case 'synthetic-data':
      return isSuperUser ? <SyntheticDataPanel /> : <SeniorViewPanel />;
    case 'llm-insights':
      return isSuperUser ? <LLMInsightsPanel /> : <SeniorViewPanel />;
    case 'camera-management':
      return canAccessCameraManagement ? <CameraManagementPanel /> : <SeniorViewPanel />;
    
    // AI Nudging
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
    
    // Caregiver Admin
    case 'caregiver-consent-manager':
      return (isPhysician || isSuperUser) ? <ConsentManagerPanel /> : <CaregiverViewPanel />;
    case 'caregiver-pending-consents':
      return (isPhysician || isSuperUser) ? <PendingConsentsPanel /> : <CaregiverViewPanel />;
    case 'caregiver-audit-log':
      return (isPhysician || isSuperUser) ? <AuditLogPanel /> : <CaregiverViewPanel />;
    case 'caregiver-consent-center':
      return (isPhysician || isSuperUser) ? <ConsentCenterPanel /> : <CaregiverViewPanel />;
    
    // Caregiver Management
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
    
    default:
      return null;
  }
}
