import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, ArrowLeft, Users, AlertTriangle, Activity, Ambulance, BedDouble } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { mockHospitalStats, mockWards } from '@/services/monitoring/commandCenterService';
import { mockEMSUnits } from '@/services/monitoring/emsTelemetryService';
import { cn } from '@/lib/utils';

const riskColors: Record<string, string> = {
  low: 'bg-success/20 border-success/30',
  moderate: 'bg-warning/20 border-warning/30',
  high: 'bg-destructive/20 border-destructive/30',
  critical: 'bg-destructive/40 border-destructive/50',
};

const CommandCenterPage: React.FC = () => {
  const navigate = useNavigate();
  const s = mockHospitalStats;

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/monitoring')} className="touch-manipulation">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Building2 className="h-7 w-7 text-united-navy dark:text-united-gold" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">Command Center</h1>
          <p className="text-sm text-muted-foreground">Hospital-wide monitoring & AI alerts</p>
        </div>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Patients', value: s.totalPatients, icon: Users },
          { label: 'ICU Beds', value: `${s.icuBeds.occupied}/${s.icuBeds.total}`, icon: BedDouble },
          { label: 'Active Alerts', value: s.activeAlerts, icon: AlertTriangle },
          { label: 'AI Uptime', value: `${s.aiUptime}%`, icon: Activity },
          { label: 'Incoming EMS', value: s.incomingEMS, icon: Ambulance },
          { label: 'Discharges', value: s.dischargesPlanned, icon: Users },
        ].map(item => (
          <Card key={item.label} className="border-border">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <item.icon className="h-5 w-5 text-united-navy dark:text-united-gold mb-1" />
              <p className="text-xl font-bold text-foreground">{item.value}</p>
              <p className="text-[10px] text-muted-foreground">{item.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Ward Heatmap Grid */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Ward Heatmap</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {mockWards.map(w => (
              <div key={w.ward} className={cn('rounded-lg border p-4 text-center', riskColors[w.riskLevel])}>
                <p className="font-semibold text-foreground text-sm">{w.ward}</p>
                <p className="text-lg font-bold text-foreground">{w.patients}/{w.capacity}</p>
                {w.criticalAlerts > 0 && (
                  <Badge variant="outline" className="mt-1 text-[10px] bg-destructive/20 text-destructive border-destructive/30">
                    {w.criticalAlerts} critical
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Incoming EMS compact */}
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Ambulance className="h-4 w-4" /> Incoming EMS
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left p-3 text-muted-foreground font-medium">Unit</th>
                  <th className="text-left p-3 text-muted-foreground font-medium">Condition</th>
                  <th className="text-center p-3 text-muted-foreground font-medium">ETA</th>
                  <th className="text-center p-3 text-muted-foreground font-medium">Risk</th>
                </tr>
              </thead>
              <tbody>
                {mockEMSUnits.filter(u => u.status !== 'arrived').map(u => (
                  <tr key={u.id} className="border-b border-border last:border-0">
                    <td className="p-3 text-foreground font-mono text-xs">{u.ambulanceId}</td>
                    <td className="p-3 text-foreground">{u.condition}</td>
                    <td className="p-3 text-center font-bold text-foreground">{u.eta}</td>
                    <td className="p-3 text-center">
                      <span className={cn('font-bold', u.riskScore >= 80 ? 'text-destructive' : 'text-warning')}>{u.riskScore}</span>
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

export default CommandCenterPage;
