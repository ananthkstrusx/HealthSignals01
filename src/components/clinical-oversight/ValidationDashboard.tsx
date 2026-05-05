/**
 * ValidationDashboard — Clinical validation view.
 * No AI terminology, no raw probabilities, no clinical diagnoses.
 * HIPAA/PDPA: Shows only derived checklist outcomes.
 */

import { CheckCircle2, AlertTriangle, XCircle, Pill, CalendarClock, ShieldAlert, ArrowRight, Fingerprint } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChecklistPanel } from './ChecklistPanel';
import type { ValidationOutput } from '@/services/clinical-oversight/agent/types';
import type { MedicationRecord, CalibrationRecord } from '@/services/clinical-oversight/agent/types';
import { useNavigate } from 'react-router-dom';

interface ValidationDashboardProps {
  output: ValidationOutput | null;
  isValidating: boolean;
  medications?: MedicationRecord[];
  calibrationHistory?: CalibrationRecord[];
  error?: string | null;
  hasNoScanData?: boolean;
}

const STATUS_BANNER = {
  validated: {
    icon: CheckCircle2,
    text: 'Physiology Consistent',
    subtext: 'All dimensions evaluated and consistent with clinical context.',
    containerClass: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
    textClass: 'text-emerald-800 dark:text-emerald-200',
  },
  reduced_confidence: {
    icon: AlertTriangle,
    text: 'Review Recommended',
    subtext: 'One or more dimensions require clinical attention.',
    containerClass: 'bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800',
    iconClass: 'text-amber-600 dark:text-amber-400',
    textClass: 'text-amber-800 dark:text-amber-200',
  },
  not_validated: {
    icon: XCircle,
    text: 'Insufficient Confidence',
    subtext: 'Estimation could not be fully validated. A follow-up assessment is advisable.',
    containerClass: 'bg-red-50 border-red-200 dark:bg-red-950/30 dark:border-red-800',
    iconClass: 'text-red-600 dark:text-red-400',
    textClass: 'text-red-800 dark:text-red-200',
  },
} as const;

const PHASE_CONFIG = {
  Stable: { chipClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' },
  Adapting: { chipClass: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300' },
  Recovering: { chipClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' },
  Drifting: { chipClass: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' },
} as const;

function SkeletonPulse() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-20 rounded-lg bg-muted" />
      <div className="h-6 rounded bg-muted w-1/3" />
      <div className="space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-14 rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  );
}

function getMostRecentCalibrationDaysAgo(calibrationHistory: CalibrationRecord[]): string {
  if (!calibrationHistory.length) return 'No calibration found';
  const sorted = [...calibrationHistory].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const days = Math.floor(
    (Date.now() - new Date(sorted[0].created_at).getTime()) / (1000 * 60 * 60 * 24)
  );
  return days === 0 ? 'Today' : `${days} day${days !== 1 ? 's' : ''} ago`;
}

export function ValidationDashboard({
  output,
  isValidating,
  medications = [],
  calibrationHistory = [],
  error,
  hasNoScanData = false,
}: ValidationDashboardProps) {
  const navigate = useNavigate();

  if (isValidating) {
    return (
      <div className="space-y-4 p-4 sm:p-5">
        <p className="text-sm text-muted-foreground font-medium">Validation pending…</p>
        <SkeletonPulse />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border border-destructive/30 bg-destructive/5 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <XCircle className="h-5 w-5 text-destructive" />
          <p className="text-sm font-medium text-destructive">Validation error: {error}</p>
        </div>
      </Card>
    );
  }

  if (hasNoScanData || !output) {
    return (
      <div className="p-8 flex flex-col items-center text-center gap-4">
        <ShieldAlert className="h-12 w-12 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium text-foreground mb-1">No scan data available</p>
          <p className="text-xs text-muted-foreground max-w-xs">
            Run an AcuVital One scan — validation will trigger automatically when the scan completes.
          </p>
        </div>
        <button
          onClick={() => navigate('/vital-signals/acuvital-one')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors min-h-[44px]"
        >
          Go to AcuVital One
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const banner = STATUS_BANNER[output.overallStatus];
  const BannerIcon = banner.icon;
  const activeMeds = medications.filter((m) => m.status === 'active' || !m.status);
  const pc = output.precisionContext;

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Status Banner */}
      <div
        className={cn(
          'flex flex-col sm:flex-row items-center sm:items-start gap-3 p-4 rounded-lg border',
          banner.containerClass
        )}
      >
        <BannerIcon className={cn('h-7 w-7 flex-shrink-0', banner.iconClass)} />
        <div>
          <h3 className={cn('font-semibold text-base', banner.textClass)}>{banner.text}</h3>
          <p className={cn('text-sm mt-0.5', banner.textClass, 'opacity-80')}>{banner.subtext}</p>
        </div>
      </div>

      {/* Explanation */}
      <Card className="border border-border">
        <CardContent className="p-4">
          <p className="text-sm text-foreground leading-relaxed">{output.explanation}</p>
        </CardContent>
      </Card>

      {/* Checklist */}
      <div>
        <h4 className="text-sm font-semibold text-foreground mb-2">Validation Checklist</h4>
        <ChecklistPanel
          checklist={output.checklist}
          agentVersion={output.agentVersion}
          timestamp={output.timestamp}
        />
      </div>

      {/* Precision Context Panel */}
      {pc && (
        <Card className="border border-border">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Fingerprint className="h-4 w-4 text-primary" />
              Precision Context
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2 space-y-3">
            {/* Baseline Reference */}
            <div className="flex items-start gap-2">
              <span className="text-xs font-medium text-muted-foreground w-28 flex-shrink-0">Baseline</span>
              <span className="text-xs text-foreground">
                {pc.baselineAnchoring.source === 'personal'
                  ? `Personal (${pc.baselineAnchoring.scanCount} scan${pc.baselineAnchoring.scanCount !== 1 ? 's' : ''})`
                  : 'Population (insufficient personal history)'}
              </span>
            </div>

            {/* Active Modifiers */}
            <div className="flex items-start gap-2">
              <span className="text-xs font-medium text-muted-foreground w-28 flex-shrink-0">Modifiers</span>
              <div className="flex flex-wrap gap-1.5">
                {pc.medicationModifiers.classesDetected.length > 0 ? (
                  pc.medicationModifiers.classesDetected.map((cls) => (
                    <span
                      key={cls}
                      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary"
                    >
                      {cls}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">None detected</span>
                )}
              </div>
            </div>

            {/* Physiological Phase */}
            <div className="flex items-start gap-2">
              <span className="text-xs font-medium text-muted-foreground w-28 flex-shrink-0">Phase</span>
              <div>
                <span
                  className={cn(
                    'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                    PHASE_CONFIG[pc.trajectoryPhase].chipClass
                  )}
                >
                  {pc.trajectoryPhase}
                </span>
                <p className="text-xs text-muted-foreground mt-1">
                  {pc.trajectoryPhaseExplanation}
                </p>
              </div>
            </div>

            {/* Trend Horizon */}
            <div className="flex items-start gap-2">
              <span className="text-xs font-medium text-muted-foreground w-28 flex-shrink-0">Trend Horizon</span>
              <span className="text-xs text-foreground">
                {pc.trendHorizon.scansUsed > 0
                  ? `Based on ${pc.trendHorizon.scansUsed} reading${pc.trendHorizon.scansUsed !== 1 ? 's' : ''} over ~${pc.trendHorizon.timeSpanDays} days`
                  : 'No trend data available'}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Medications + Calibration (2-col on sm+) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Active Medications */}
        <Card className="border border-border">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Pill className="h-4 w-4 text-muted-foreground" />
              Active Medications
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {activeMeds.length === 0 ? (
              <p className="text-xs text-muted-foreground">No active medications on file.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {activeMeds.map((med) => (
                  <span
                    key={med.id}
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground"
                  >
                    {med.name}
                    {med.resolvedDrugClass && (
                      <span className="ml-1 text-muted-foreground">({med.resolvedDrugClass})</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Calibration Indicator */}
        <Card className="border border-border">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-muted-foreground" />
              Calibration Status
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <p className="text-sm font-medium text-foreground">
              Last calibrated:{' '}
              <span className="text-primary">
                {getMostRecentCalibrationDaysAgo(calibrationHistory)}
              </span>
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Calibrations older than 30 days reduce validation confidence.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Disclaimer */}
      <div className="rounded-md bg-muted/50 border border-border px-4 py-3">
        <p className="text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Clinical Note:</strong> This validation supports
          clinical awareness only and is not a diagnosis. Results are derived from physiological
          estimation patterns and should be considered alongside direct clinical assessment.
        </p>
      </div>
    </div>
  );
}
