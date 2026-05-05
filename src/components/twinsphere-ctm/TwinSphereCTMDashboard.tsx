/**
 * TwinSphereCTMDashboard Component
 * Main dashboard for Forecura TwinSphere CTM™ module
 * 
 * Clinical Trial Mode provides controlled, protocol-aligned 
 * longitudinal data governance for clinical evaluation and validation.
 * 
 * Governance Constraints:
 * - No real-time model learning or adaptation
 * - No personalization updates during Trial Mode
 * - No diagnostic, predictive, or prescriptive claims
 * - All analytical outputs version-locked during observation
 */

import { Shield, FlaskConical, Info, AlertTriangle, Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { CTMStatusPanel } from './CTMStatusPanel';
import { TrialProtocolPanel } from './TrialProtocolPanel';
import { ObservationWindowPanel } from './ObservationWindowPanel';
import { DataQualityPanel } from './DataQualityPanel';
import { VersionLockedAnalysisPanel } from './VersionLockedAnalysisPanel';
import { CohortSummaryPanel } from './CohortSummaryPanel';
import { AuditExportPanel } from './AuditExportPanel';
import { CTMDataSeeder } from './CTMDataSeeder';
import { useCTMData } from '@/hooks/useCTMData';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

interface TwinSphereCTMDashboardProps {
  className?: string;
}

export const TwinSphereCTMDashboard = ({
  className,
}: TwinSphereCTMDashboardProps) => {
  const queryClient = useQueryClient();
  const {
    configuration,
    protocols,
    observationWindows,
    dataQuality,
    versionLockedAnalyses,
    cohortSummaries,
    auditLogs,
    isLoading,
    isAuthorizedController,
    toggleTrialMode,
  } = useCTMData();

  const [selectedProtocolId, setSelectedProtocolId] = useState<string | undefined>();

  const handleToggleTrialMode = (enabled: boolean) => {
    toggleTrialMode.mutate(enabled);
  };

  const handleExportRequest = (type: string) => {
    toast.info(`Export requested: ${type}`, {
      description: 'Export functionality will be available in a future update.',
    });
  };

  const handleDataSeeded = () => {
    // Invalidate all CTM queries to refresh data
    queryClient.invalidateQueries({ queryKey: ['ctm'] });
  };

  const hasExistingData = protocols.length > 0;

  if (isLoading) {
    return (
      <div className={cn("space-y-6", className)}>
        <Skeleton className="h-12 w-full" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(7)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const trialModeActive = configuration?.trial_mode_enabled ?? false;

  return (
    <div className={cn("space-y-4 md:space-y-6 px-2 sm:px-0", className)}>
      {/* Header - Mobile Optimized */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="p-1.5 sm:p-2 bg-primary/10 rounded-lg shrink-0">
            <FlaskConical className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold flex flex-wrap items-center gap-1 sm:gap-2">
              <span className="truncate">Forecura TwinSphere CTM™</span>
              <Badge variant="secondary" className="text-[10px] sm:text-xs font-normal shrink-0">
                Clinical Trial Mode
              </Badge>
            </h1>
            <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
              Protocol-aligned longitudinal data governance
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {trialModeActive ? (
            <Badge className="bg-emerald-500 hover:bg-emerald-600 text-[10px] sm:text-xs">
              <Shield className="h-3 w-3 mr-1" />
              Trial Mode Active
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-[10px] sm:text-xs">
              Standard Mode
            </Badge>
          )}
        </div>
      </header>

      {/* Objective Statement - Mobile Optimized */}
      <Alert className="border-primary/20 bg-primary/5">
        <Info className="h-4 w-4 text-primary shrink-0" />
        <div>
          <AlertTitle className="text-xs sm:text-sm font-medium">Module Purpose</AlertTitle>
          <AlertDescription className="text-[10px] sm:text-xs text-muted-foreground">
            Forecura TwinSphere CTM™ supports longitudinal individual data governance required 
            for clinical evaluation and clinical trial workflows. This module is intended exclusively 
            for clinical observation and evaluation, not for diagnostic or therapeutic use.
          </AlertDescription>
        </div>
      </Alert>

      {/* Governance Constraints Notice - Mobile Optimized */}
      <Alert variant="default" className="border-amber-500/30 bg-amber-500/5">
        <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
        <div className="w-full">
          <AlertTitle className="text-xs sm:text-sm font-medium text-amber-600">Governance Constraints</AlertTitle>
          <AlertDescription className="text-[10px] sm:text-xs text-muted-foreground grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 mt-2">
            <div className="flex items-center gap-1">
              <Lock className="h-3 w-3 shrink-0" />
              <span>No real-time model learning</span>
            </div>
            <div className="flex items-center gap-1">
              <Lock className="h-3 w-3 shrink-0" />
              <span>No personalization during Trial Mode</span>
            </div>
            <div className="flex items-center gap-1">
              <Lock className="h-3 w-3 shrink-0" />
              <span>No diagnostic/prescriptive claims</span>
            </div>
            <div className="flex items-center gap-1">
              <Lock className="h-3 w-3 shrink-0" />
              <span>Version-locked outputs only</span>
            </div>
          </AlertDescription>
        </div>
      </Alert>

      {/* Demo Data Seeder - visible to authorized users */}
      {isAuthorizedController && (
        <CTMDataSeeder 
          onDataSeeded={handleDataSeeded}
          hasExistingData={hasExistingData}
        />
      )}

      {/* Main Content Grid - Mobile First */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {/* Row 1: Status & Protocol */}
        <CTMStatusPanel
          configuration={configuration}
          isAuthorizedController={isAuthorizedController}
          onToggleTrialMode={handleToggleTrialMode}
          isToggling={toggleTrialMode.isPending}
          className="col-span-1"
        />
        
        <TrialProtocolPanel
          protocols={protocols}
          selectedProtocolId={selectedProtocolId}
          onSelectProtocol={setSelectedProtocolId}
          isAuthorizedController={isAuthorizedController}
          canEdit={true}
          className="col-span-1"
        />

        <ObservationWindowPanel
          windows={observationWindows}
          protocols={protocols}
          isAuthorizedController={isAuthorizedController}
          canEdit={true}
          className="col-span-1"
        />

        {/* Row 2: Data Quality & Version Lock */}
        <DataQualityPanel
          metrics={dataQuality}
          className="col-span-1"
        />

        <VersionLockedAnalysisPanel
          analyses={versionLockedAnalyses}
          className="col-span-1 md:col-span-2"
        />

        {/* Row 3: Cohort & Audit */}
        <CohortSummaryPanel
          summaries={cohortSummaries}
          className="col-span-1"
        />

        <AuditExportPanel
          auditLogs={auditLogs}
          onExportRequest={handleExportRequest}
          className="col-span-1 md:col-span-2"
        />
      </div>

      {/* Footer - Mobile Optimized */}
      <div className="text-center text-[10px] sm:text-xs text-muted-foreground/70 pt-3 sm:pt-4 border-t border-border/30 space-y-1">
        <p>
          Forecura TwinSphere CTM™ • Clinical Trial Mode • Read-Only Panels
        </p>
        <p className="hidden sm:block">
          No modification of TwinSphere core behavior • Isolated from wellness workflows • 
          Extensible for multi-study and CRO access
        </p>
        <p className="sm:hidden">
          No modification of TwinSphere core behavior
        </p>
      </div>
    </div>
  );
};

export default TwinSphereCTMDashboard;
