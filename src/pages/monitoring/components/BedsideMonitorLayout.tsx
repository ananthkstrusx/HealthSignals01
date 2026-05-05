/**
 * BedsideMonitorLayout – 3-column tablet-first bedside view
 * PRD §4.1: Left (vitals), Center (AI), Right (governance)
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wifi, WifiOff, Signal } from 'lucide-react';
import { PatientHeader, type OverallStatus } from './PatientHeader';
import { VitalCard, type TrendDirection, type VitalStatus } from './VitalCard';
import { MonitoringAIInsightCard, type RiskLevel } from './MonitoringAIInsightCard';
import { EMRApprovalPanel } from './EMRApprovalPanel';
import { DegradationBanner, type DegradationMode } from './DegradationBanner';

export interface VitalReading {
  label: string;
  value: number | string | null;
  unit: string;
  trend?: TrendDirection;
  timestamp?: string;
  status?: VitalStatus;
  isStale?: boolean;
}

export interface BedsideMonitorLayoutProps {
  // Patient
  patientName: string;
  mrn?: string;
  bed?: string;
  ward?: string;
  age?: number;
  sex?: string;
  overallStatus?: OverallStatus;

  // Left panel
  vitals?: VitalReading[];
  deviceConnected?: boolean;
  signalQuality?: number; // 0-100

  // Center panel – AI
  stabilityIndex?: number | string;
  stabilityStatus?: string;
  stabilityConfidence?: number;
  physioTrend?: string;
  physioConfidence?: number;
  circadianDeviation?: string;
  twinRisk?: RiskLevel;
  twinExplanation?: string;
  twinConfidence?: number;

  // Right panel
  emrReady?: boolean;
  discrepancies?: string[];
  lastAuditTimestamp?: string;
  onEMRApprove?: () => void;
  onEMRHold?: () => void;
  emrSubmitting?: boolean;

  // Degradation
  degradation?: DegradationMode;

  className?: string;
}

export function BedsideMonitorLayout({
  patientName, mrn, bed, ward, age, sex, overallStatus = 'stable',
  vitals = [],
  deviceConnected = true,
  signalQuality = 85,
  stabilityIndex, stabilityStatus, stabilityConfidence,
  physioTrend, physioConfidence, circadianDeviation,
  twinRisk, twinExplanation, twinConfidence,
  emrReady = false, discrepancies = [], lastAuditTimestamp,
  onEMRApprove, onEMRHold, emrSubmitting,
  degradation,
  className,
}: BedsideMonitorLayoutProps) {
  const sqiLabel = signalQuality >= 75 ? 'High' : signalQuality >= 50 ? 'Medium' : 'Low';

  return (
    <div className={cn('space-y-4', className)}>
      {/* Patient header */}
      <PatientHeader
        name={patientName}
        mrn={mrn}
        bed={bed}
        ward={ward}
        age={age}
        sex={sex}
        status={overallStatus}
      />

      {/* Degradation banner */}
      <DegradationBanner mode={degradation ?? null} />

      {/* 3-column grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* === LEFT: Vitals === */}
        <div className="space-y-3">
          <Card className="p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                {deviceConnected ? (
                  <Wifi className="h-4 w-4 text-primary" />
                ) : (
                  <WifiOff className="h-4 w-4 text-destructive" />
                )}
                Device {deviceConnected ? 'Connected' : 'Disconnected'}
              </div>
              <Badge variant="outline" className="flex items-center gap-1 text-xs">
                <Signal className="h-3 w-3" />
                SQI: {signalQuality}% ({sqiLabel})
              </Badge>
            </div>
          </Card>

          {vitals.length > 0 ? (
            vitals.map((v, i) => (
              <VitalCard key={i} {...v} />
            ))
          ) : (
            <Card className="p-6 text-center text-muted-foreground text-sm">
              No live vitals available
            </Card>
          )}
        </div>

        {/* === CENTER: AI Intelligence === */}
        <div className="space-y-3">
          <MonitoringAIInsightCard
            title="AcuVital Stability Index"
            value={stabilityIndex}
            subtitle={stabilityStatus}
            confidence={stabilityConfidence}
            mode="gauge"
            disabled={degradation === 'ai-unavailable'}
            disabledReason="AI services temporarily unavailable"
          />
          <MonitoringAIInsightCard
            title="PhysioTrace Trend"
            value={physioTrend || '—'}
            subtitle={circadianDeviation ? `Circadian: ${circadianDeviation}` : undefined}
            confidence={physioConfidence}
            mode="gauge"
            disabled={degradation === 'ai-unavailable'}
            disabledReason="AI services temporarily unavailable"
          />
          <MonitoringAIInsightCard
            title="TwinSphere Risk"
            riskLevel={twinRisk}
            confidence={twinConfidence}
            explanation={twinExplanation}
            mode="risk-band"
            disabled={degradation === 'ai-unavailable'}
            disabledReason="AI services temporarily unavailable"
          />
        </div>

        {/* === RIGHT: Governance === */}
        <div className="space-y-3 md:col-span-2 xl:col-span-1">
          <EMRApprovalPanel
            ready={emrReady}
            discrepancies={discrepancies}
            lastAuditTimestamp={lastAuditTimestamp}
            onApprove={onEMRApprove || (() => {})}
            onHold={onEMRHold || (() => {})}
            isSubmitting={emrSubmitting}
          />
        </div>
      </div>
    </div>
  );
}

export default BedsideMonitorLayout;
