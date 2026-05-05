/**
 * Circadian Intelligence Panel
 * 
 * Unified 7-parameter dashboard for AcuVital One
 * Displays: NRS, NDA, CDS, CRC, CAR, CRT, CBI
 * 
 * COMPLIANCE:
 * - Labels only (no numeric values)
 * - "AI Estimate – Not for Diagnostics" footer
 * - Data sufficiency gates enforced
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Moon, 
  Sun, 
  Activity, 
  TrendingUp, 
  Clock, 
  Gauge, 
  Shield,
  AlertCircle,
  CheckCircle2,
  XCircle,
  MinusCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCircadianIntelligence } from '@/hooks/useCircadianIntelligence';
import { AcuVitalAIEstimateTooltip } from '@/components/acuvital/ui/AcuVitalAIEstimateTooltip';

interface CircadianIntelligencePanelProps {
  userId?: string;
}

// Status color mapping
const getStatusColor = (status: string): string => {
  const positive = ['Complete', 'Dipping', 'Stable', 'Aligned', 'Normal', 'Strong', 'Optimal', 'Balanced', 'Early'];
  const neutral = ['Partial', 'Moderate', 'Mild Drift', 'Variable'];
  const negative = ['Incomplete', 'Non-dipping', 'Non-Dipping', 'Disrupted', 'Delayed', 'Flattened', 'Impaired'];
  const insufficient = ['Insufficient Data', 'Awaiting Data'];

  if (positive.includes(status)) return 'text-green-600 dark:text-green-400';
  if (neutral.includes(status)) return 'text-yellow-600 dark:text-yellow-400';
  if (negative.includes(status)) return 'text-red-600 dark:text-red-400';
  if (insufficient.includes(status)) return 'text-muted-foreground';
  return 'text-foreground';
};

const getStatusIcon = (status: string) => {
  const positive = ['Complete', 'Dipping', 'Stable', 'Aligned', 'Normal', 'Strong', 'Optimal', 'Balanced'];
  const negative = ['Incomplete', 'Non-dipping', 'Non-Dipping', 'Disrupted', 'Delayed', 'Flattened', 'Impaired'];
  const insufficient = ['Insufficient Data', 'Awaiting Data'];

  if (positive.includes(status)) return <CheckCircle2 className="h-4 w-4 text-green-500" />;
  if (negative.includes(status)) return <XCircle className="h-4 w-4 text-red-500" />;
  if (insufficient.includes(status)) return <MinusCircle className="h-4 w-4 text-muted-foreground" />;
  return <AlertCircle className="h-4 w-4 text-yellow-500" />;
};

interface ParameterRowProps {
  label: string;
  fullName: string;
  status: string;
  description: string;
  icon: React.ReactNode;
}

function ParameterRow({ label, fullName, status, description, icon }: ParameterRowProps) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-united-blue-light/20 last:border-b-0">
      <div className="flex items-center gap-3">
        <div className="p-1.5 bg-united-navy/10 dark:bg-united-gold/10 rounded">
          {icon}
        </div>
        <div>
          <AcuVitalAIEstimateTooltip category="composite" showIndicator={false}>
            <span className="font-semibold text-sm text-foreground">{label}</span>
          </AcuVitalAIEstimateTooltip>
          <p className="text-xs text-muted-foreground">{fullName}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {getStatusIcon(status)}
        <Badge 
          variant="outline" 
          className={cn(
            "text-xs font-medium",
            getStatusColor(status)
          )}
        >
          {status}
        </Badge>
      </div>
    </div>
  );
}

export function CircadianIntelligencePanel({ userId }: CircadianIntelligencePanelProps) {
  const { metrics, dataQuality, isLoading, error } = useCircadianIntelligence(userId);

  if (isLoading) {
    return (
      <Card className="border-united-blue-light/50">
        <CardContent className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-united-gold" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-red-500/50">
        <CardContent className="flex items-center justify-center py-8 text-red-500">
          <AlertCircle className="h-5 w-5 mr-2" />
          <span className="text-sm">{error}</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-united-blue-light/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Moon className="h-5 w-5 text-united-gold" />
            <CardTitle className="text-base text-united-navy dark:text-white">
              Circadian Intelligence
            </CardTitle>
          </div>
          {dataQuality && (
            <Badge 
              variant={dataQuality.hasMinimumData ? 'default' : 'secondary'}
              className="text-xs"
            >
              {dataQuality.totalSessions} sessions • {dataQuality.daysWithData} days
            </Badge>
          )}
        </div>
        <CardDescription className="text-xs">
          Behavioral rhythms derived from longitudinal rPPG scans
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* CBI Composite Header */}
        {metrics && (
          <div className="p-4 bg-gradient-to-r from-united-navy/5 to-united-gold/5 dark:from-united-navy/20 dark:to-united-gold/10 rounded-lg border border-united-blue-light/30">
            <div className="flex items-center justify-between">
              <div>
                <AcuVitalAIEstimateTooltip category="composite">
                  <span className="text-sm font-semibold text-united-navy dark:text-white">
                    Circadian Balance Index
                  </span>
                </AcuVitalAIEstimateTooltip>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Weighted composite of all parameters
                </p>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(metrics.cbi.status)}
                <Badge 
                  className={cn(
                    "text-sm font-semibold px-3 py-1",
                    metrics.cbi.status === 'Optimal' && "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
                    metrics.cbi.status === 'Balanced' && "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
                    metrics.cbi.status === 'Moderate' && "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
                    metrics.cbi.status === 'Impaired' && "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
                    metrics.cbi.status === 'Insufficient Data' && "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                  )}
                >
                  {metrics.cbi.status}
                </Badge>
              </div>
            </div>
          </div>
        )}

        {/* Data Sufficiency Warning */}
        {dataQuality && !dataQuality.hasMinimumData && (
          <div className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-yellow-700 dark:text-yellow-400">
              <p className="font-medium">Insufficient Data for Full Assessment</p>
              <p className="mt-0.5">
                Requires ≥5 sessions across ≥3 days with AM/PM mix.
                Current: {dataQuality.totalSessions} sessions, {dataQuality.amSessionCount} AM, {dataQuality.pmSessionCount} PM.
              </p>
            </div>
          </div>
        )}

        {/* Parameter Grid */}
        {metrics && (
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Component Breakdown
            </h4>
            
            <ParameterRow
              label="NRS"
              fullName="Nighttime Recovery Score"
              status={metrics.nrs.status}
              description="How effectively the body recovers overnight"
              icon={<Moon className="h-4 w-4 text-united-navy dark:text-united-gold" />}
            />
            
            <ParameterRow
              label="NDA"
              fullName="Non-Dipping Awareness"
              status={metrics.nda.status}
              description="Detects absence of normal nighttime HR/BP drop"
              icon={<TrendingUp className="h-4 w-4 text-united-navy dark:text-united-gold" />}
            />
            
            <ParameterRow
              label="CDS"
              fullName="Circadian Disruption Score"
              status={metrics.cds.status}
              description="Degree of misalignment between physiology and day-night cycle"
              icon={<Activity className="h-4 w-4 text-united-navy dark:text-united-gold" />}
            />
            
            <ParameterRow
              label="CRC"
              fullName="Circadian Rhythm Consistency"
              status={metrics.crc.status}
              description="How stable and repeatable daily rhythms are"
              icon={<Gauge className="h-4 w-4 text-united-navy dark:text-united-gold" />}
            />
            
            <ParameterRow
              label="CAR"
              fullName="Circadian Amplitude Ratio"
              status={metrics.car.status}
              description="Strength of day-night physiological contrast"
              icon={<Sun className="h-4 w-4 text-united-navy dark:text-united-gold" />}
            />
            
            <ParameterRow
              label="CRT"
              fullName="Circadian Recovery Timing"
              status={metrics.crt.status}
              description="How early or late the body enters recovery mode"
              icon={<Clock className="h-4 w-4 text-united-navy dark:text-united-gold" />}
            />
          </div>
        )}

        {/* Compliance Footer */}
        <div className="flex items-center justify-center gap-1.5 pt-3 border-t border-united-blue-light/20">
          <Shield className="h-3 w-3 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">
            AI Estimate – Not for Diagnostics • No sleep staging or hormone inference
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export default CircadianIntelligencePanel;
