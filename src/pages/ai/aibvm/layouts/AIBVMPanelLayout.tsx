/**
 * AIBVM Panel Layout — UA-themed tile navigator
 * Navy active bg, Gold border, white text, 88px mobile touch targets
 */

import { 
  FlaskConical, Shield, Zap, BarChart3, Users, Activity, Database, Brain, Cloud, 
  Bell, FileCheck, UserCheck, AlertTriangle, GitBranch, LucideIcon
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useAIBVMPanels } from '../context/useAIBVMPanels';
import { LoadingState } from '@/pages/ai/biomarkers/components/LoadingState';
import type { AIBVMPanel } from '../types/AIBVMState';

// Panel imports
import { OnboardingPanel } from '../panels/OnboardingPanel';
import { MeasurementPanel } from '../panels/MeasurementPanel';
import { BVValidationsPanel } from '../panels/BVValidationsPanel';
import { LabLinkagePanel } from '../panels/LabLinkagePanel';
import { AITrainingPanel } from '../panels/AITrainingPanel';
import { DataLoggingPanel } from '../panels/DataLoggingPanel';
import { CloudSyncPanel } from '../panels/CloudSyncPanel';
import { DashboardPanel } from '../panels/DashboardPanel';
import { NotificationsPanel } from '../panels/NotificationsPanel';
import { GCPCompliancePanel } from '../panels/GCPCompliancePanel';
import { ConsentPanel } from '../panels/ConsentPanel';
import ScreeningClinicianDashboard from '@/components/screening/ScreeningClinicianDashboard';
import { CoefficientGovernancePanel } from '../panels/CoefficientGovernancePanel';
import { CoefficientLifecyclePanel } from '../panels/CoefficientLifecyclePanel';

interface TileConfig {
  id: AIBVMPanel;
  label: string;
  icon: LucideIcon;
  description: string;
  superUserOnly?: boolean;
}

const tiles: TileConfig[] = [
  // Data Collection
  { id: 'onboarding', label: 'Onboarding', icon: Users, description: 'Participant registration' },
  { id: 'measurement', label: 'Measurement', icon: FlaskConical, description: 'Biomarker capture' },
  { id: 'bv-validations', label: 'B&V Validation', icon: Activity, description: 'Bland–Altman checks' },
  // Lab & Linkage
  { id: 'lab-linkage', label: 'Lab Linkage', icon: Database, description: 'Lab data pairing' },
  // AI & Training
  { id: 'ai-training', label: 'AI Training', icon: Brain, description: 'ML model monitor', superUserOnly: true },
  // Screening & Alerts
  { id: 'screening', label: 'Screening', icon: AlertTriangle, description: 'PSL + IADL + DACL' },
  // Infrastructure
  { id: 'data-logging', label: 'Data Logging', icon: Shield, description: 'Audit trail' },
  { id: 'cloud-sync', label: 'Cloud Sync', icon: Cloud, description: 'Sync status' },
  // Analytics
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, description: 'Validation metrics' },
  { id: 'notifications', label: 'Alerts', icon: Bell, description: 'Admin notifications' },
  // Compliance
  { id: 'gcp-compliance', label: 'GCP Compliance', icon: FileCheck, description: 'Regulatory checks' },
  { id: 'consent', label: 'Consent', icon: UserCheck, description: 'Consent management' },
  // Coefficient Governance
  { id: 'coefficient-governance', label: 'Coeff. Governance', icon: Shield, description: 'CAAE dual-mode', superUserOnly: true },
  // CLM Lifecycle
  { id: 'clm-lifecycle', label: 'CLM Lifecycle', icon: GitBranch, description: 'Coefficient lifecycle', superUserOnly: true },
];

export function AIBVMPanelLayout() {
  const { activePanel, setActivePanel, isLoading, hasAccess, isSuperUser } = useAIBVMPanels();

  if (isLoading) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <LoadingState message="Loading AI Biomarkers Validation module..." />
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <Shield className="h-5 w-5" />
              Access Restricted
            </CardTitle>
            <CardDescription>
              AI Biomarkers Validation Module (AIBVM) requires administrative privileges
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-4 py-10">
              <Shield className="h-16 w-16 text-destructive mx-auto" />
              <h2 className="text-2xl font-bold">Access Denied</h2>
              <p className="text-muted-foreground max-w-md mx-auto">
                This module requires administrative privileges to access the validation workflow.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const visibleTiles = tiles.filter(t => !t.superUserOnly || isSuperUser);

  const renderActivePanel = () => {
    switch (activePanel) {
      case 'onboarding': return <OnboardingPanel />;
      case 'measurement': return <MeasurementPanel />;
      case 'bv-validations': return <BVValidationsPanel />;
      case 'lab-linkage': return <LabLinkagePanel />;
      case 'ai-training': return isSuperUser ? <AITrainingPanel /> : <OnboardingPanel />;
      case 'screening': return <ScreeningClinicianDashboard />;
      case 'data-logging': return <DataLoggingPanel />;
      case 'cloud-sync': return <CloudSyncPanel />;
      case 'dashboard': return <DashboardPanel />;
      case 'notifications': return <NotificationsPanel />;
      case 'gcp-compliance': return <GCPCompliancePanel />;
      case 'consent': return <ConsentPanel />;
      case 'coefficient-governance': return isSuperUser ? <CoefficientGovernancePanel /> : <OnboardingPanel />;
      case 'clm-lifecycle': return isSuperUser ? <CoefficientLifecyclePanel /> : <OnboardingPanel />;
      default: return <OnboardingPanel />;
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* UA-Themed Header */}
      <div className="bg-united-navy rounded-xl p-4 sm:p-6 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <FlaskConical className="h-6 w-6 text-united-gold" />
              AI Biomarkers Validation & Training
            </h1>
            <p className="text-white/70 text-sm mt-1">
              Comprehensive validation workflow with real-time ML training
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isSuperUser && (
              <Badge className="bg-united-gold text-united-navy font-semibold">
                <Zap className="h-3 w-3 mr-1" />
                Super User
              </Badge>
            )}
            <Badge variant="outline" className="border-white/30 text-white">
              <Shield className="h-3 w-3 mr-1" />
              Admin Access
            </Badge>
            <Badge variant="outline" className="border-white/30 text-white">
              <BarChart3 className="h-3 w-3 mr-1" />
              {visibleTiles.length}-Module Workflow
            </Badge>
          </div>
        </div>
      </div>

      {/* UA Tile Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {visibleTiles.map((tile) => {
          const Icon = tile.icon;
          const isActive = activePanel === tile.id;
          return (
            <button
              key={tile.id}
              onClick={() => setActivePanel(tile.id)}
              className={cn(
                "flex flex-col items-center justify-center p-4 sm:p-5 rounded-lg border-2 transition-all duration-200",
                "min-h-[88px] touch-manipulation",
                "focus:outline-none focus:ring-2 focus:ring-united-gold/50",
                isActive
                  ? "bg-united-navy border-united-gold text-white shadow-lg"
                  : "bg-white dark:bg-card border-united-blue-light hover:border-united-gold hover:shadow-md"
              )}
            >
              <Icon className={cn(
                "h-7 w-7 sm:h-8 sm:w-8 mb-1.5",
                isActive ? "text-united-gold" : "text-united-navy dark:text-white"
              )} />
              <span className={cn(
                "font-semibold text-xs sm:text-sm text-center leading-tight",
                isActive ? "text-white" : "text-united-navy dark:text-white"
              )}>
                {tile.label}
              </span>
              <span className={cn(
                "text-[10px] sm:text-xs mt-0.5 text-center hidden sm:block",
                isActive ? "text-white/70" : "text-muted-foreground"
              )}>
                {tile.description}
              </span>
              {tile.superUserOnly && (
                <Badge className="mt-1 text-[9px] px-1 py-0 bg-united-gold/20 text-united-gold border-united-gold/30">
                  Restricted
                </Badge>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Panel Content */}
      <div className="min-h-[400px]">
        {renderActivePanel()}
      </div>
    </div>
  );
}
