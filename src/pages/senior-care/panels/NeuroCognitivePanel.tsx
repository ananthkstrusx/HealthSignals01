import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, Layers, Activity, Eye, Waves } from 'lucide-react';
import { NCESummaryWidget } from '@/components/nce/NCESummaryWidget';
import { NeuroCognitiveEngine } from '@/services/nce';
import type { NCEInput } from '@/services/nce/nceTypes';
import { useSeniorCarePanels } from '../context/useSeniorCarePanels';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';

export function NeuroCognitivePanel() {
  const { userId } = useSeniorCarePanels();
  const latestScan = useAcuVitalDataStore((s) => s.latestScan);

  const hasFace = !!(latestScan?.nceFeatures?.faceInput?.confidence && latestScan.nceFeatures.faceInput.confidence > 0);
  const hasEye = !!(latestScan?.nceFeatures?.eyeInput?.confidence && latestScan.nceFeatures.eyeInput.confidence > 0);

  const input: NCEInput = useMemo(() => ({
    userId: userId || 'senior-patient',
    timestamp: new Date().toISOString(),
    physio: {
      heartRate: latestScan?.vitals?.heartRate ?? 72,
      systolicBP: latestScan?.vitals?.systolicBp ?? 134,
      diastolicBP: latestScan?.vitals?.diastolicBp ?? 84,
      spO2: latestScan?.vitals?.spo2 ?? 96,
      respiratoryRate: latestScan?.vitals?.respiratoryRate ?? 17,
      hrvSDNN: latestScan?.vitals?.hrv ?? 38,
      signalQualityScore: latestScan?.signalQualityScore ?? 0.85,
    },
    face: latestScan?.nceFeatures?.faceInput ?? undefined,
    eye: latestScan?.nceFeatures?.eyeInput ?? undefined,
  }), [userId, latestScan]);

  const hasLiveData = !!latestScan?.vitals;

  const insight = useMemo(() => {
    const engine = new NeuroCognitiveEngine();
    return engine.analyze(input);
  }, [input]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Brain className="h-6 w-6 text-united-gold" />
        <div>
          <h2 className="text-xl font-bold text-united-navy dark:text-white">NeuroCognitive Engine</h2>
          <p className="text-sm text-muted-foreground">
            Brain-aligned cognitive intelligence for senior care
          </p>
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
          ⚠️ Using fallback values — run a scan for live data.
        </div>
      )}

      <NCESummaryWidget input={input} />

      {/* Module Contributions */}
      <Card className="border-muted">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Layers className="h-4 w-4 text-muted-foreground" />
            Module Contributions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {insight.moduleContributions.map(mc => (
              <div key={mc.module} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={mc.status === 'contributed' ? 'default' : 'secondary'}
                    className="text-xs capitalize"
                  >
                    {mc.module.replace('_', ' ')}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 text-muted-foreground">
                  <span className="text-xs">
                    Weight: {(mc.weight * 100).toFixed(0)}%
                  </span>
                  {mc.riskScore !== undefined && (
                    <span className="text-xs font-mono">
                      Risk: {(mc.riskScore * 100).toFixed(0)}%
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
