import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Ambulance, ArrowLeft, AlertTriangle, HeartPulse } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { mockEMSUnits, type EMSUnit } from '@/services/monitoring/emsTelemetryService';
import { cn } from '@/lib/utils';

const statusColor: Record<EMSUnit['status'], string> = {
  'en-route': 'bg-info/20 text-info border-info/30',
  arriving: 'bg-warning/20 text-warning border-warning/30',
  arrived: 'bg-success/20 text-success border-success/30',
  transferring: 'bg-primary/20 text-primary border-primary/30',
};

const EMSTelemetryPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/monitoring')} className="touch-manipulation">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Ambulance className="h-7 w-7 text-united-navy dark:text-united-gold" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">EMS Telemetry</h1>
          <p className="text-sm text-muted-foreground">Incoming ambulance patients — LifeBot DREAMS</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {mockEMSUnits.map(u => (
          <Card key={u.id} className={cn('border-border', u.riskScore >= 85 && 'border-destructive/50')}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="font-mono text-sm text-muted-foreground">{u.ambulanceId}</span>
                  {u.ecgAlert && <AlertTriangle className="h-4 w-4 text-destructive animate-pulse" />}
                </CardTitle>
                <Badge variant="outline" className={cn('text-[10px]', statusColor[u.status])}>{u.status}</Badge>
              </div>
              <p className="text-sm font-medium text-foreground">{u.condition}</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">ETA</span>
                <span className="font-bold text-foreground">{u.eta}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Risk Score</span>
                <span className={cn('font-bold', u.riskScore >= 80 ? 'text-destructive' : u.riskScore >= 60 ? 'text-warning' : 'text-success')}>{u.riskScore}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
                <div className="flex items-center gap-1.5">
                  <HeartPulse className="h-3.5 w-3.5 text-destructive" />
                  <span className="text-xs text-foreground">{u.vitals.heartRate} bpm</span>
                </div>
                <div className="text-xs text-foreground">SpO₂: {u.vitals.spo2}%</div>
                <div className="text-xs text-foreground">BP: {u.vitals.bloodPressure}</div>
                <div className="text-xs text-foreground">RR: {u.vitals.respiratoryRate}/min</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default EMSTelemetryPage;
