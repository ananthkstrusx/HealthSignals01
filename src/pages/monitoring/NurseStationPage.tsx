import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, ArrowLeft, ArrowUpDown, Eye, AlertTriangle, Brain } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { mockNurseStationPatients, mockUnitOverview, type NurseStationPatient } from '@/services/monitoring/nurseStationService';
import { cn } from '@/lib/utils';
import { NeuroCognitiveEngine } from '@/services/nce';
import type { NCEInput, RiskLevel } from '@/services/nce/nceTypes';

const NCE_BADGE: Record<RiskLevel, string> = {
  low: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400',
  high: 'bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900/30 dark:text-orange-400',
  critical: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-400',
};

function getNCELevel(patient: NurseStationPatient): RiskLevel {
  const engine = new NeuroCognitiveEngine();
  const input: NCEInput = {
    userId: patient.id,
    physio: {
      heartRate: 72 + patient.riskScore * 0.3,
      systolicBP: 110 + patient.riskScore * 0.5,
      spO2: 99 - patient.riskScore * 0.05,
    },
  };
  return engine.analyze(input).unifiedRiskLevel;
}

const statusStyle: Record<NurseStationPatient['status'], string> = {
  stable: 'bg-success/20 text-success border-success/30',
  attention: 'bg-warning/20 text-warning border-warning/30',
  critical: 'bg-destructive/20 text-destructive border-destructive/30',
  discharged: 'bg-muted text-muted-foreground border-border',
};

const NurseStationPage: React.FC = () => {
  const navigate = useNavigate();
  const [sortDesc, setSortDesc] = useState(true);

  const sorted = useMemo(() =>
    [...mockNurseStationPatients].sort((a, b) => sortDesc ? b.riskScore - a.riskScore : a.riskScore - b.riskScore),
    [sortDesc]
  );

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/monitoring')} className="touch-manipulation">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Users className="h-7 w-7 text-united-navy dark:text-united-gold" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Nurse Station</h1>
          <p className="text-sm text-muted-foreground">Multi-patient overview with risk ranking</p>
        </div>
      </div>

      {/* Unit Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {mockUnitOverview.map(u => (
          <Card key={u.ward} className="border-border">
            <CardContent className="p-4">
              <p className="text-sm font-semibold text-foreground">{u.ward}</p>
              <p className="text-lg font-bold text-foreground">{u.occupied}/{u.totalBeds}</p>
              <div className="flex items-center gap-1 mt-1">
                {u.criticalCount > 0 && (
                  <Badge variant="outline" className="text-[10px] bg-destructive/20 text-destructive border-destructive/30">{u.criticalCount} critical</Badge>
                )}
                {u.alertsCount > 0 && (
                  <Badge variant="outline" className="text-[10px] bg-warning/20 text-warning border-warning/30">{u.alertsCount} alerts</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Patient Table */}
      <Card className="border-border">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Patient List</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setSortDesc(!sortDesc)} className="gap-1 touch-manipulation">
            <ArrowUpDown className="h-3.5 w-3.5" /> Risk {sortDesc ? '↓' : '↑'}
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left p-3 text-muted-foreground font-medium">Patient</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">Bed</th>
                  <th className="text-center p-3 text-muted-foreground font-medium">Risk</th>
                  <th className="text-center p-3 text-muted-foreground font-medium hidden sm:table-cell">Alerts</th>
                  <th className="text-center p-3 text-muted-foreground font-medium">Status</th>
                  <th className="text-center p-3 text-muted-foreground font-medium hidden md:table-cell">NCE</th>
                  <th className="text-right p-3 text-muted-foreground font-medium hidden sm:table-cell">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map(p => (
                  <tr key={p.id} className="border-b border-border last:border-0">
                    <td className="p-3">
                      <div className="text-foreground font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.primaryDx}</div>
                    </td>
                    <td className="p-3 text-foreground font-mono text-xs">{p.bed}</td>
                    <td className="p-3 text-center">
                      <span className={cn('font-bold', p.riskScore >= 70 ? 'text-destructive' : p.riskScore >= 40 ? 'text-warning' : 'text-success')}>{p.riskScore}</span>
                    </td>
                    <td className="p-3 text-center hidden sm:table-cell">
                      {p.alertsCount > 0 ? (
                        <span className="flex items-center justify-center gap-1 text-warning">
                          <AlertTriangle className="h-3.5 w-3.5" /> {p.alertsCount}
                        </span>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="p-3 text-center">
                      <Badge variant="outline" className={cn('text-[10px]', statusStyle[p.status])}>{p.status}</Badge>
                    </td>
                    <td className="p-3 text-center hidden md:table-cell">
                      {(() => {
                        const level = getNCELevel(p);
                        return (
                          <Badge variant="outline" className={cn('text-[10px] gap-1', NCE_BADGE[level])}>
                            <Brain className="h-3 w-3" />
                            {level.toUpperCase()}
                          </Badge>
                        );
                      })()}
                    </td>
                    <td className="p-3 text-right hidden sm:table-cell">
                      <Button variant="ghost" size="sm" className="gap-1 touch-manipulation"><Eye className="h-3.5 w-3.5" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NurseStationPage;
