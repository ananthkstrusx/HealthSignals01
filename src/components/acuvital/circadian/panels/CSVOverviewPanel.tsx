/**
 * CSV Overview Panel
 * 
 * Displays Circadian Signature Vector components
 * Labels only - no numeric values per compliance
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Activity, TrendingUp, Heart, Clock, Shield } from 'lucide-react';
import { CircadianStatusBadge } from '../ui/CircadianStatusBadge';
import { DataSufficiencyIndicator } from '../ui/DataSufficiencyIndicator';
import { cn } from '@/lib/utils';
import type { CircadianSignatureVector, CircadianRhythmSession } from '@/types/circadian';
import type { CircadianStatusLabel } from '../types/CircadianTileTypes';

interface CSVOverviewPanelProps {
  csvData: CircadianSignatureVector | null;
  sessions: CircadianRhythmSession[];
}

function getStatusFromValue(value: number, thresholds: { high: number; medium: number }): CircadianStatusLabel {
  if (value >= thresholds.high) return 'Stable';
  if (value >= thresholds.medium) return 'Moderate';
  if (value > 0) return 'Variable';
  return 'Insufficient Data';
}

export function CSVOverviewPanel({ csvData, sessions }: CSVOverviewPanelProps) {
  // Calculate session metrics for sufficiency check
  const amSessions = sessions.filter(s => s.session_type === 'morning').length;
  const pmSessions = sessions.filter(s => 
    s.session_type === 'evening' || s.session_type === 'midday'
  ).length;
  
  const avgFaceConfidence = sessions.length > 0
    ? sessions.reduce((sum, s) => sum + s.face_tracking_confidence, 0) / sessions.length
    : 0;
  
  const avgMotionRMS = sessions.length > 0
    ? sessions.reduce((sum, s) => sum + s.motion_artifacts_score, 0) / sessions.length
    : 0;

  // Derive status labels from CSV data
  const hrvStatus = csvData 
    ? getStatusFromValue(1 - Math.abs(csvData.hrv_phase_drift), { high: 0.7, medium: 0.4 })
    : 'Insufficient Data';
  
  const pulseStatus = csvData
    ? getStatusFromValue(1 - csvData.pulse_amplitude_variability, { high: 0.6, medium: 0.3 })
    : 'Insufficient Data';
  
  const rsaStatus = csvData?.rsa_patterns?.quality
    ? getStatusFromValue(csvData.rsa_patterns.quality, { high: 0.7, medium: 0.4 })
    : 'Insufficient Data';
  
  const entropyStatus = csvData
    ? getStatusFromValue(1 - csvData.time_of_day_entropy, { high: 0.7, medium: 0.4 })
    : 'Insufficient Data';

  const components = [
    {
      id: 'hrv-drift',
      icon: TrendingUp,
      label: 'HRV Phase Drift',
      description: 'Shift in peak HRV timing across days',
      status: hrvStatus
    },
    {
      id: 'pulse-var',
      icon: Activity,
      label: 'Pulse Amplitude',
      description: 'Diurnal modulation of pulse amplitude',
      status: pulseStatus
    },
    {
      id: 'rsa',
      icon: Heart,
      label: 'RSA Patterns',
      description: 'Respiration-linked HR oscillations',
      status: rsaStatus
    },
    {
      id: 'entropy',
      icon: Clock,
      label: 'Time-of-Day Entropy',
      description: 'Stability of physiology across dayparts',
      status: entropyStatus
    }
  ];

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg text-united-navy flex items-center gap-2">
                <Activity className="h-5 w-5 text-united-gold" />
                Circadian Signature Vector
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Physiological rhythm fingerprint computed across multiple sessions
              </CardDescription>
            </div>
            <CircadianStatusBadge 
              status={csvData ? 'Stable' : 'Insufficient Data'} 
              size="sm"
            />
          </div>
        </CardHeader>
      </Card>

      {/* Data Sufficiency */}
      <Card className="border-united-blue-light/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-united-navy flex items-center gap-2">
            <Shield className="h-4 w-4 text-united-gold" />
            Data Quality Gates
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataSufficiencyIndicator
            sessionCount={sessions.length}
            amSessionCount={amSessions}
            pmSessionCount={pmSessions}
            avgFaceConfidence={avgFaceConfidence}
            avgMotionRMS={avgMotionRMS}
          />
        </CardContent>
      </Card>

      {/* CSV Components Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {components.map((comp) => {
          const Icon = comp.icon;
          return (
            <Card 
              key={comp.id}
              className={cn(
                "border-united-blue-light/50 transition-all",
                comp.status === 'Insufficient Data' && "opacity-60"
              )}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-united-blue-muted">
                    <Icon className="h-4 w-4 text-united-navy" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-united-navy dark:text-foreground">
                        {comp.label}
                      </span>
                      <CircadianStatusBadge status={comp.status} size="sm" />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {comp.description}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Compliance Footer */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-1">
        <Shield className="h-3 w-3" />
        <span>AI Estimate – Not for Diagnostics</span>
      </div>
    </div>
  );
}

export default CSVOverviewPanel;
