/**
 * NCE Monitoring Panel
 * Monitoring-context view of the NeuroCognitive Engine
 * v1.1: Pulls live physio + face/eye data from AcuVital store.
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, Activity, ShieldCheck, Eye, Cpu, Waves, Navigation } from 'lucide-react';
import { NCESummaryWidget } from '@/components/nce/NCESummaryWidget';
import type { NCEInput, NCEModuleId } from '@/services/nce/nceTypes';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';

const moduleDescriptions: { id: NCEModuleId; name: string; desc: string; icon: React.ElementType }[] = [
  { id: 'face', name: 'Face Encoder', desc: 'Landmark → Z_face', icon: Brain },
  { id: 'eye', name: 'Eye Tracker', desc: 'Gaze → Z_eye', icon: Eye },
  { id: 'physio', name: 'Physio Signals', desc: 'Vitals → Z_physio', icon: Activity },
  { id: 'cross_modal', name: 'Cross-Modal', desc: 'Z_proxy fusion', icon: Cpu },
  { id: 'temporal', name: 'Temporal Engine', desc: 'Trajectory & drift', icon: Navigation },
  { id: 'trust', name: 'Trust Layer', desc: 'Confidence scoring', icon: ShieldCheck },
];

const NCEMonitoringPanel: React.FC = () => {
  const latestScan = useAcuVitalDataStore((s) => s.latestScan);

  const hasLiveData = !!latestScan?.vitals;
  const hasFace = !!(latestScan?.nceFeatures?.faceInput?.confidence && latestScan.nceFeatures.faceInput.confidence > 0);
  const hasEye = !!(latestScan?.nceFeatures?.eyeInput?.confidence && latestScan.nceFeatures.eyeInput.confidence > 0);

  const monitoringInput: NCEInput = useMemo(() => ({
    userId: latestScan?.userId || 'monitoring-patient-001',
    timestamp: new Date().toISOString(),
    physio: {
      heartRate: latestScan?.vitals?.heartRate ?? 88,
      systolicBP: latestScan?.vitals?.systolicBp ?? 142,
      diastolicBP: latestScan?.vitals?.diastolicBp ?? 91,
      spO2: latestScan?.vitals?.spo2 ?? 95,
      respiratoryRate: latestScan?.vitals?.respiratoryRate ?? 20,
      signalQualityScore: latestScan?.signalQualityScore ?? 0.78,
    },
    face: latestScan?.nceFeatures?.faceInput ?? undefined,
    eye: latestScan?.nceFeatures?.eyeInput ?? undefined,
  }), [latestScan]);

  const getModuleStatus = (id: NCEModuleId): 'active' | 'pending' => {
    if (id === 'face') return hasFace ? 'active' : 'pending';
    if (id === 'eye') return hasEye ? 'active' : 'pending';
    if (id === 'physio') return hasLiveData ? 'active' : 'pending';
    return 'active'; // cross_modal, temporal, trust are always active
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Brain className="h-7 w-7 text-united-gold" />
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-united-navy dark:text-white">NeuroCognitive Engine</h2>
          <p className="text-sm text-muted-foreground">Brain-aligned cognitive risk fusion for monitored patients</p>
        </div>
      </div>

      {/* Modality Status */}
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className={hasLiveData ? 'border-green-500/50 text-green-600' : 'border-muted text-muted-foreground'}>
          <Activity className="h-3 w-3 mr-1" /> Physio {hasLiveData ? '✅' : '⚠️'}
        </Badge>
        <Badge variant="outline" className={hasFace ? 'border-green-500/50 text-green-600' : 'border-muted text-muted-foreground'}>
          <Brain className="h-3 w-3 mr-1" /> Face {hasFace ? '✅' : '❌'}
        </Badge>
        <Badge variant="outline" className={hasEye ? 'border-green-500/50 text-green-600' : 'border-muted text-muted-foreground'}>
          <Eye className="h-3 w-3 mr-1" /> Eye {hasEye ? '✅' : '❌'}
        </Badge>
        <Badge variant="outline" className="border-muted text-muted-foreground">
          <Waves className="h-3 w-3 mr-1" /> EEG ❌
        </Badge>
      </div>

      {!hasLiveData && (
        <div className="rounded-lg border border-united-gold/30 bg-united-gold/5 px-4 py-2 text-sm text-yellow-700 dark:text-yellow-400">
          ⚠️ Using fallback values — run a scan for live monitoring data.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <NCESummaryWidget input={monitoringInput} showLink />

        <Card className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Brain className="h-4 w-4 text-united-gold" />
              NCE Pipeline Modules
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {moduleDescriptions.map(mod => {
              const Icon = mod.icon;
              const status = getModuleStatus(mod.id);
              return (
                <div key={mod.id} className="flex items-center justify-between p-2 rounded bg-muted/50 min-h-[44px] touch-manipulation">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <span className="text-sm font-medium text-foreground">{mod.name}</span>
                      <p className="text-xs text-muted-foreground">{mod.desc}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className={`text-xs ${status === 'active' ? 'border-green-500/50 text-green-600' : ''}`}>
                    {status === 'active' ? 'Active' : 'Pending'}
                  </Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default NCEMonitoringPanel;
