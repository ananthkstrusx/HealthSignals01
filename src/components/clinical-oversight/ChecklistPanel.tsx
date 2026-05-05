/**
 * ChecklistPanel — 8-row core + 4-row precision validation checklist.
 * Display only — no edit controls.
 * HIPAA/PDPA: Shows derived status labels only, no raw biometric values.
 */

import { CheckCircle2, AlertTriangle, XCircle, Fingerprint } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import type { ChecklistItem, ValidationStatus } from '@/services/clinical-oversight/agent/types';

const STATUS_CONFIG: Record<ValidationStatus, {
  icon: typeof CheckCircle2;
  iconClass: string;
  chipClass: string;
  label: string;
}> = {
  validated: {
    icon: CheckCircle2,
    iconClass: 'text-emerald-500',
    chipClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    label: 'Consistent',
  },
  reduced_confidence: {
    icon: AlertTriangle,
    iconClass: 'text-amber-500',
    chipClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    label: 'Review',
  },
  not_validated: {
    icon: XCircle,
    iconClass: 'text-red-500',
    chipClass: 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300',
    label: 'Insufficient',
  },
};

interface ChecklistPanelProps {
  checklist: ReadonlyArray<ChecklistItem>;
  agentVersion: string;
  timestamp: string;
}

function ChecklistRow({ item, index }: { item: ChecklistItem; index: number }) {
  const config = STATUS_CONFIG[item.status];
  const Icon = config.icon;

  return (
    <div
      key={`${item.dimension}-${index}`}
      className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3 p-4"
    >
      <Icon className={cn('h-5 w-5 mt-0.5 flex-shrink-0', config.iconClass)} />
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-sm text-foreground">
            {item.dimension}
          </span>
          <span
            className={cn(
              'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
              config.chipClass
            )}
          >
            {config.label}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
          {item.explanation}
        </p>
      </div>
    </div>
  );
}

export function ChecklistPanel({ checklist, agentVersion, timestamp }: ChecklistPanelProps) {
  const formattedTime = new Date(timestamp).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const coreItems = checklist.filter(i => !i.isPrecisionDimension);
  const precisionItems = checklist.filter(i => i.isPrecisionDimension);

  return (
    <div className="space-y-3">
      {/* Core Validation Checklist */}
      <Card className="border border-border">
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {coreItems.map((item, index) => (
              <ChecklistRow key={`core-${item.dimension}-${index}`} item={item} index={index} />
            ))}
          </div>
          <div className="px-4 py-3 border-t border-border bg-muted/30 rounded-b-lg">
            <p className="text-xs text-muted-foreground">
              Agent v{agentVersion} • {formattedTime}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Precision Factors Section */}
      {precisionItems.length > 0 && (
        <Card className="border border-border">
          <CardContent className="p-0">
            <div className="px-4 py-3 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2">
                <Fingerprint className="h-4 w-4 text-primary" />
                <span className="text-xs font-semibold text-foreground">Precision Factors</span>
                <span className="text-xs text-muted-foreground">— Personalization applied</span>
              </div>
            </div>
            <div className="divide-y divide-border">
              {precisionItems.map((item, index) => (
                <ChecklistRow key={`prec-${item.dimension}-${index}`} item={item} index={index} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
