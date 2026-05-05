/**
 * GovernedInsightsView
 * Renders all 9 system panels in PRD-mandated order, gated by COA decision.
 * Each system checks masking before rendering.
 */

import React from 'react';
import { ShieldCheck, ShieldAlert, ShieldOff, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { AcuVitalsPanel } from '@/components/acuvital/panels/AcuVitalsPanel';
import { AcuMetabolicPanel } from '@/components/acuvital/panels/AcuMetabolicPanel';
import { AcuElectrolytePanel } from '@/components/acuvital/panels/AcuElectrolytePanel';
import { AcuRenalPanel } from '@/components/acuvital/panels/AcuRenalPanel';
import { AcuNeuroRiskPanel } from '@/components/acuvital/panels/AcuNeuroRiskPanel';
import { AcuRespiratoryRiskPanel } from '@/components/acuvital/panels/AcuRespiratoryRiskPanel';
import { AcuCircadianPanel } from '@/components/acuvital/panels/AcuCircadianPanel';
import { AcuEBRAPanel } from '@/components/acuvital/panels/AcuEBRAPanel';
import { AcuCompositePanel } from '@/components/acuvital/panels/AcuCompositePanel';
import { GovernedExportController } from './GovernedExportController';
import type { COADecision } from '@/services/clinical-oversight/governance/coaTypes';

interface GovernedInsightsViewProps {
  decision: COADecision;
  canViewData: boolean;
  canExportData: boolean;
}

const GOVERNANCE_DISCLAIMER = 'AI Estimate – Not for Diagnostics. This system does not diagnose disease or recommend treatment.';

/** Check if a system is masked by the COA decision */
function isSystemMasked(system: string, maskedSystems: string[]): boolean {
  return maskedSystems.some(m =>
    system.toLowerCase().includes(m.toLowerCase()) ||
    m.toLowerCase().includes(system.toLowerCase())
  );
}

function MaskedSystemCard({ systemName }: { systemName: string }) {
  return (
    <Card className="border-muted opacity-60">
      <CardContent className="py-8 text-center">
        <AlertTriangle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground font-medium">{systemName}</p>
        <p className="text-xs text-muted-foreground mt-1">
          This system is currently masked by the Clinical Oversight Agent
        </p>
      </CardContent>
    </Card>
  );
}

export function GovernedInsightsView({ decision, canViewData, canExportData }: GovernedInsightsViewProps) {
  // FAILSAFE: If cannot view, show governance message
  if (!canViewData) {
    const isRejected = decision.status === 'REJECTED';
    return (
      <Card className="border-destructive/30">
        <CardContent className="py-16 text-center">
          {isRejected ? (
            <ShieldOff className="h-12 w-12 text-destructive mx-auto mb-4" />
          ) : (
            <ShieldAlert className="h-12 w-12 text-warning mx-auto mb-4" />
          )}
          <p className="text-lg font-semibold text-foreground">
            {isRejected ? 'Insights Currently Unavailable' : 'Validation In Progress'}
          </p>
          <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
            {decision.explanation}
          </p>
        </CardContent>
      </Card>
    );
  }

  const { maskedSystems } = decision;
  const StatusIcon = decision.status === 'APPROVED' ? ShieldCheck : ShieldAlert;
  const statusColor = decision.status === 'APPROVED'
    ? 'text-green-600 dark:text-green-400'
    : 'text-amber-600 dark:text-amber-400';

  return (
    <div className="space-y-4">
      {/* Governance Header */}
      <Card className="border-united-gold/30 bg-united-blue-muted/10">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <StatusIcon className={cn('h-5 w-5', statusColor)} />
              <CardTitle className="text-base text-united-navy dark:text-white">
                Governed Physiological Insights
              </CardTitle>
              <Badge variant="outline" className="text-[10px]">
                v{decision.agentVersion}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                Validated: {new Date(decision.timestamp).toLocaleString()}
              </span>
              {canExportData && <GovernedExportController decision={decision} />}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Disclaimer */}
      <p className="text-xs text-muted-foreground text-center italic px-4">
        {GOVERNANCE_DISCLAIMER}
      </p>

      {/* 1. Circadian */}
      {isSystemMasked('Circadian', maskedSystems)
        ? <MaskedSystemCard systemName="Circadian" />
        : <AcuCircadianPanel />
      }

      {/* 2. Core Vitals */}
      {isSystemMasked('Core Vitals', maskedSystems)
        ? <MaskedSystemCard systemName="Core Vitals" />
        : <AcuVitalsPanel />
      }

      {/* 3. Neuro-Autonomic */}
      {isSystemMasked('Neuro-Autonomic', maskedSystems)
        ? <MaskedSystemCard systemName="Neuro-Autonomic" />
        : <AcuNeuroRiskPanel />
      }

      {/* 4. Metabolic */}
      {isSystemMasked('Metabolic', maskedSystems)
        ? <MaskedSystemCard systemName="Metabolic" />
        : <AcuMetabolicPanel />
      }

      {/* 5. Renal & Electrolyte */}
      {isSystemMasked('Renal', maskedSystems)
        ? <MaskedSystemCard systemName="Renal & Electrolyte" />
        : (
          <>
            <AcuRenalPanel />
            <AcuElectrolytePanel />
          </>
        )
      }

      {/* 6. Respiratory */}
      {isSystemMasked('Respiratory', maskedSystems)
        ? <MaskedSystemCard systemName="Respiratory" />
        : <AcuRespiratoryRiskPanel />
      }

      {/* 7. EBRA */}
      {isSystemMasked('EBRA', maskedSystems)
        ? <MaskedSystemCard systemName="EBRA" />
        : <AcuEBRAPanel />
      }

      {/* 8. PhysioTrace Summary */}
      {isSystemMasked('PhysioTrace', maskedSystems)
        ? <MaskedSystemCard systemName="PhysioTrace" />
        : <AcuCompositePanel />
      }
    </div>
  );
}
