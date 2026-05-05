import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Shield, Users, FlaskConical, Database, Cloud, BarChart3, Bell, Brain, 
  Activity, AlertTriangle, FileCheck, UserCheck, LucideIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useMLAccess } from '@/hooks/useMLAccess';
import { ParticipantOnboardingNode } from '@/components/aibvm/ParticipantOnboardingNode';
import { MeasurementNode } from '@/components/aibvm/MeasurementNode';
import { LabLinkageNode } from '@/components/aibvm/LabLinkageNode';
import { DataLoggingNode } from '@/components/aibvm/DataLoggingNode';
import { CloudSyncNode } from '@/components/aibvm/CloudSyncNode';
import { ValidationDashboardNode } from '@/components/aibvm/ValidationDashboardNode';
import { AdminNotificationNode } from '@/components/aibvm/AdminNotificationNode';
import { BloodPressureValidationNode } from '@/components/aibvm/BloodPressureValidationNode';
import { BiomarkerValidationNode } from '@/components/aibvm/BiomarkerValidationNode';
import { BIOMARKER_CONFIGS } from '@/components/aibvm/biomarkerConfigs';
import { AITrainingMonitor } from '@/components/ai-training/AITrainingMonitor';
import GCPComplianceDashboard from '@/components/gcp-compliance/GCPComplianceDashboard';
import { AIServiceConsentPanel, AI_SERVICE_KEYS } from '@/components/consent/AIServiceConsentPanel';
import ScreeningClinicianDashboard from '@/components/screening/ScreeningClinicianDashboard';

// ─── Tile Configuration ───

interface TileConfig {
  id: string;
  label: string;
  icon: LucideIcon;
  description: string;
  group: string;
}

const tiles: TileConfig[] = [
  // Data Collection
  { id: 'onboarding', label: 'Onboarding', icon: Users, description: 'Participant enrollment', group: 'Data Collection' },
  { id: 'measurement', label: 'Measurement', icon: FlaskConical, description: 'Capture readings', group: 'Data Collection' },
  { id: 'bv-validations', label: 'B&V Validations', icon: Activity, description: 'Blood & vitals checks', group: 'Data Collection' },
  // Lab & Linkage
  { id: 'lab-linkage', label: 'Lab Linkage', icon: Database, description: 'Lab data linking', group: 'Lab & Linkage' },
  // AI & Training
  { id: 'ai-training', label: 'AI Training', icon: Brain, description: 'ML training monitor', group: 'AI & Training' },
  // Screening (PSL + IADL + DACL + CDAS)
  { id: 'screening', label: 'Screening', icon: AlertTriangle, description: 'PSL + IADL + DACL', group: 'Screening & Alerts' },
  // Infrastructure
  { id: 'data-logging', label: 'Data Logging', icon: Shield, description: 'Audit trail', group: 'Infrastructure' },
  { id: 'cloud-sync', label: 'Cloud Sync', icon: Cloud, description: 'Sync status', group: 'Infrastructure' },
  // Analytics
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, description: 'Validation metrics', group: 'Analytics & Alerts' },
  { id: 'notifications', label: 'Admin Alerts', icon: Bell, description: 'Alert management', group: 'Analytics & Alerts' },
  // Compliance
  { id: 'gcp-compliance', label: 'GCP', icon: FileCheck, description: 'Compliance checks', group: 'Compliance' },
  { id: 'consent', label: 'Consent', icon: UserCheck, description: 'Data permissions', group: 'Compliance' },
];

// ─── Panel Content Renderer ───

function PanelContent({ tileId }: { tileId: string }) {
  switch (tileId) {
    case 'onboarding':
      return <ParticipantOnboardingNode />;
    case 'measurement':
      return <MeasurementNode />;
    case 'bv-validations':
      return (
        <div className="space-y-6">
          <BloodPressureValidationNode />
          <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.heart_rate} />
          <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.respiration_rate} />
          <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.oxygen_saturation} />
          <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.hemoglobin} />
          <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.hba1c} />
          <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.blood_glucose} />
          <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.total_cholesterol} />
          <BiomarkerValidationNode biomarker={BIOMARKER_CONFIGS.bilirubin} />
        </div>
      );
    case 'lab-linkage':
      return <LabLinkageNode />;
    case 'ai-training':
      return <AITrainingMonitor />;
    case 'screening':
      return <ScreeningClinicianDashboard />;
    case 'data-logging':
      return <DataLoggingNode />;
    case 'cloud-sync':
      return <CloudSyncNode />;
    case 'dashboard':
      return <ValidationDashboardNode />;
    case 'notifications':
      return <AdminNotificationNode />;
    case 'gcp-compliance':
      return <GCPComplianceDashboard />;
    case 'consent':
      return (
        <AIServiceConsentPanel 
          aiServiceKey={AI_SERVICE_KEYS.AI_BIOMARKERS}
          aiServiceName="AI Biomarkers Validation"
          description="Grant or revoke access to your AI Biomarkers validation data for physicians, nurses, and family members"
        />
      );
    default:
      return <p className="text-muted-foreground text-sm">Select a module above.</p>;
  }
}

// ─── Main Component ───

export default function AIBiomarkersValidation() {
  const { user } = useAuth();
  const { isAdmin, hasRole, loading: permissionsLoading } = useSecurePermissions(user?.id);
  const { hasMLAccess, loading: mlLoading } = useMLAccess();
  const [activeTile, setActiveTile] = useState<string | null>(null);

  const hasAIBVMAccess = isAdmin() || hasRole('super_user') || hasRole('org_admin') || hasMLAccess;
  const isSuperUser = hasRole('super_user');
  const loading = permissionsLoading || mlLoading;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-united-gold"></div>
      </div>
    );
  }

  if (!hasAIBVMAccess) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-8">
        <div className="text-center space-y-4 pt-10 sm:pt-20">
          <Shield className="h-12 w-12 sm:h-16 sm:w-16 text-destructive mx-auto" />
          <h2 className="text-xl sm:text-2xl font-bold text-foreground">Access Denied</h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto">
            This module requires administrative privileges to access the validation workflow.
          </p>
        </div>
      </div>
    );
  }

  // Group tiles
  const groups = tiles.reduce<Record<string, TileConfig[]>>((acc, tile) => {
    (acc[tile.group] ??= []).push(tile);
    return acc;
  }, {});

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* UA-Themed Header */}
      <div className="bg-united-navy rounded-xl p-4 sm:p-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <FlaskConical className="h-7 w-7 sm:h-9 sm:w-9 text-united-gold" />
            <div>
              <h1 className="text-lg sm:text-2xl font-bold tracking-tight">
                AI Biomarkers Validation & Training
              </h1>
              <p className="text-xs sm:text-sm text-white/70 mt-0.5">
                12-Module Workflow · ML Training · PSL + IADL + DACL Screening
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-united-gold text-united-navy font-semibold text-xs">
              {isSuperUser ? 'Super User' : 'Admin'}
            </Badge>
            <Badge variant="outline" className="border-white/30 text-white text-xs">
              {tiles.length} Modules
            </Badge>
          </div>
        </div>
      </div>

      {/* UA Tile Navigator */}
      {Object.entries(groups).map(([groupName, groupTiles]) => (
        <div key={groupName} className="space-y-2">
          <h3 className="text-xs font-semibold text-united-navy-lighter dark:text-united-gold-light uppercase tracking-wider px-1">
            {groupName}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
            {groupTiles.map((tile) => {
              const Icon = tile.icon;
              const isActive = activeTile === tile.id;

              return (
                <button
                  key={tile.id}
                  onClick={() => setActiveTile(isActive ? null : tile.id)}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-lg border-2 transition-all duration-200",
                    "min-h-[88px] p-3 sm:p-4 touch-manipulation",
                    "focus:outline-none focus:ring-2 focus:ring-united-gold/50",
                    "hover:shadow-md",
                    isActive
                      ? "bg-united-navy text-white border-united-gold shadow-lg"
                      : "bg-white dark:bg-card border-united-blue-light hover:border-united-gold"
                  )}
                >
                  <Icon className={cn(
                    "h-6 w-6 sm:h-7 sm:w-7 mb-1.5",
                    isActive ? "text-united-gold" : "text-united-navy dark:text-white"
                  )} />
                  <span className={cn(
                    "font-semibold text-xs sm:text-sm text-center leading-tight",
                    isActive ? "text-white" : "text-black dark:text-white"
                  )}>
                    {tile.label}
                  </span>
                  <span className={cn(
                    "text-[10px] mt-1 text-center hidden sm:block",
                    isActive ? "text-white/70" : "text-black/60 dark:text-white/60"
                  )}>
                    {tile.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Panel Content — Renders below tiles */}
      {activeTile && (
        <Card className="border-2 border-united-gold/30">
          <CardHeader className="pb-2 bg-united-navy/5 dark:bg-united-navy/20 border-b border-united-gold/20">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              {(() => {
                const tile = tiles.find(t => t.id === activeTile);
                const Icon = tile?.icon ?? Activity;
                return (
                  <>
                    <Icon className="h-5 w-5 text-united-navy dark:text-united-gold" />
                    <span>{tile?.label}</span>
                    <Badge variant="outline" className="ml-auto text-[10px]">
                      {tile?.description}
                    </Badge>
                  </>
                );
              })()}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-6">
            <PanelContent tileId={activeTile} />
          </CardContent>
        </Card>
      )}

      {!activeTile && (
        <div className="flex items-center justify-center py-12 text-muted-foreground">
          <div className="text-center space-y-2">
            <FlaskConical className="h-10 w-10 mx-auto text-united-navy-lighter/50" />
            <p className="text-sm">Select a module above to begin</p>
          </div>
        </div>
      )}
    </div>
  );
}
