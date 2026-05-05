import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, Stethoscope, Activity, Eye, Cpu, Waves, ShieldCheck } from 'lucide-react';
import { NCESummaryWidget } from './NCESummaryWidget';
import type { NCEInput, NCEModuleId } from '@/services/nce/nceTypes';

const MODULE_INFO: { id: NCEModuleId; label: string; icon: React.ElementType }[] = [
  { id: 'face', label: 'Face', icon: Brain },
  { id: 'eye', label: 'Eye', icon: Eye },
  { id: 'physio', label: 'Physio', icon: Activity },
  { id: 'eeg', label: 'EEG', icon: Waves },
  { id: 'cross_modal', label: 'Cross-Modal', icon: Cpu },
  { id: 'temporal', label: 'Temporal', icon: Activity },
  { id: 'cognitive', label: 'Cognitive', icon: Brain },
  { id: 'trust', label: 'Trust', icon: ShieldCheck },
];

interface NCEHMSOverviewProps {
  userId?: string;
}

export function NCEHMSOverview({ userId }: NCEHMSOverviewProps) {
  const input: NCEInput = useMemo(() => ({
    userId: userId || 'hms-patient',
    timestamp: new Date().toISOString(),
    physio: {
      heartRate: 74,
      systolicBP: 128,
      diastolicBP: 82,
      spO2: 97,
      respiratoryRate: 16,
      hrvSDNN: 42,
      signalQualityScore: 0.88,
    },
  }), [userId]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Stethoscope className="h-6 w-6 text-united-navy" />
        <div>
          <h2 className="text-xl font-bold text-united-navy dark:text-white">NeuroCognitive Clinical Intelligence</h2>
          <p className="text-sm text-muted-foreground">
            Brain-aligned risk fusion for clinical decision support
          </p>
        </div>
      </div>

      <NCESummaryWidget input={input} filterCategory="clinical" />

      <Card className="border-muted">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-foreground" />
            NCE Pipeline Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MODULE_INFO.map(mod => {
              const Icon = mod.icon;
              return (
                <Badge key={mod.id} variant="outline" className="justify-center py-1.5 text-xs min-h-[36px] touch-manipulation">
                  <Icon className="h-3 w-3 mr-1" />
                  {mod.label}
                </Badge>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
