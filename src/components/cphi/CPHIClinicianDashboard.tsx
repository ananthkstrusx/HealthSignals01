/**
 * CPHI Clinician Dashboard — Patient monitoring with baseline & PhysioTrace context
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Stethoscope, AlertTriangle, Clock, User, Loader2, Compass } from 'lucide-react';
import { useClinicianPatients } from '@/hooks/cphi/useCPHIData';
import CPHIDemoBanner from './CPHIDemoBanner';

const CPHIClinicianDashboard: React.FC = () => {
  const { patients, isLoading, isDemoMode } = useClinicianPatients();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const sorted = [...patients].sort((a, b) => a.pipelineResult.cphi.score - b.pipelineResult.cphi.score);
  const alerts = sorted.filter((p) => p.pipelineResult.cphi.category === 'high_risk' || p.pipelineResult.cphi.category === 'elevated_stress');

  return (
    <div className="space-y-6">
      <CPHIDemoBanner visible={isDemoMode} />

      {/* Alerts */}
      {alerts.length > 0 && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" />
              Active Risk Alerts ({alerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {alerts.map((p) => (
              <div key={p.scanId} className="flex items-center justify-between p-2 bg-background rounded-md border">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">Patient {p.userId.slice(0, 6)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-foreground">CPHI: {p.pipelineResult.cphi.score}</span>
                  <Badge variant="outline" className="border-destructive/40 text-destructive text-xs">
                    {p.pipelineResult.cphi.label}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Patient List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-muted-foreground" />
            Patient Roster
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {sorted.map((p) => {
              const r = p.pipelineResult;
              return (
                <div key={p.scanId} className="p-3 border rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center">
                        <User className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">Patient {p.userId.slice(0, 6)}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {new Date(p.scanTimestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-foreground">{r.cphi.score}</p>
                      <Badge variant="outline" className="text-xs capitalize">
                        {r.cphi.category.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  </div>

                  {/* Mini indices bar */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'VSI', value: r.vsi.score },
                      { label: 'MBI', value: r.mbi.score },
                      { label: 'NRC', value: r.nrc.score },
                    ].map((idx) => (
                      <div key={idx.label} className="text-center">
                        <p className="text-xs text-muted-foreground">{idx.label}</p>
                        <Progress value={idx.value * 100} className="h-1 mt-1" />
                        <p className="text-xs font-medium text-foreground mt-0.5">{(idx.value * 100).toFixed(0)}</p>
                      </div>
                    ))}
                  </div>

                  {/* Baseline + PTI + Risk context */}
                  <div className="flex flex-wrap gap-1">
                    {/* Baseline status */}
                    {p.longitudinalBaseline && (
                      <Badge variant="secondary" className="text-xs capitalize">
                        Baseline: {p.longitudinalBaseline.baselineStatus}
                      </Badge>
                    )}

                    {/* PhysioTrace direction */}
                    {p.physioTraceState && (
                      <Badge variant="outline" className={`text-xs ${getDirectionClass(p.physioTraceState.direction)}`}>
                        <Compass className="h-3 w-3 mr-0.5" />
                        {p.physioTraceState.direction}
                      </Badge>
                    )}

                    {/* Detected patterns */}
                    {p.longitudinalBaseline?.detectedPatterns.map((pat, i) => (
                      <Badge key={i} variant="outline" className="text-xs border-orange-500/40 text-orange-600">
                        {pat.label}
                      </Badge>
                    ))}

                    {/* Risk factors */}
                    {r.risk.overallRisk > 0.3 && (
                      <>
                        {[...r.risk.cardiovascular.factors, ...r.risk.metabolic.factors, ...r.risk.autonomic.factors]
                          .slice(0, 3)
                          .map((f, i) => (
                            <Badge key={`risk-${i}`} variant="secondary" className="text-xs">{f}</Badge>
                          ))}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

function getDirectionClass(dir: string): string {
  switch (dir) {
    case 'improving': return 'border-green-500/40 text-green-600';
    case 'stabilizing': return 'border-blue-500/40 text-blue-600';
    case 'drifting': return 'border-orange-500/40 text-orange-600';
    default: return '';
  }
}

export default CPHIClinicianDashboard;
