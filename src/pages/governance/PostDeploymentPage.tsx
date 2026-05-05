import React, { useState } from 'react';
import { Activity, AlertTriangle, Pause, Bell } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const performanceData = [
  { week: 'W1', acuvital: 94, physiotrace: 91, twinsphere: 89 },
  { week: 'W2', acuvital: 93, physiotrace: 92, twinsphere: 90 },
  { week: 'W3', acuvital: 95, physiotrace: 90, twinsphere: 88 },
  { week: 'W4', acuvital: 92, physiotrace: 89, twinsphere: 87 },
  { week: 'W5', acuvital: 91, physiotrace: 91, twinsphere: 86 },
  { week: 'W6', acuvital: 90, physiotrace: 88, twinsphere: 85 },
];

const driftAlerts = [
  { id: 1, model: 'TwinSphere Risk Engine', severity: 'warning', message: 'Performance degradation detected: accuracy dropped 4% over 6 weeks.', date: '2026-02-25' },
  { id: 2, model: 'PhysioTrace Mobility Analyzer', severity: 'critical', message: 'Suspended due to high override rate (8 overrides in 30 days).', date: '2026-02-20' },
];

const revalidations = [
  { model: 'AcuVital Signal Interpreter', dueDate: '2026-03-15', status: 'upcoming' },
  { model: 'TwinSphere Scenario Simulator', dueDate: '2026-03-01', status: 'overdue' },
];

const PostDeploymentPage: React.FC = () => {
  const { toast } = useToast();
  const [paused, setPaused] = useState<string[]>([]);

  const togglePause = (model: string) => {
    setPaused((prev) => prev.includes(model) ? prev.filter((m) => m !== model) : [...prev, model]);
    toast({ title: paused.includes(model) ? 'Model resumed' : 'Model paused', description: `${model} has been ${paused.includes(model) ? 'resumed' : 'paused'} for safety review.` });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Activity className="h-5 w-5 text-[hsl(var(--united-navy))]" />
        <h2 className="text-xl font-bold text-foreground">Post-Deployment Monitoring</h2>
      </div>
      <p className="text-sm text-muted-foreground">AI pharmacovigilance — clinical safety terminology only.</p>

      {/* Performance Trends */}
      <Card className="border-[hsl(var(--united-navy)/0.15)]">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Model Performance Trends (Accuracy %)</CardTitle></CardHeader>
        <CardContent>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis domain={[80, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="acuvital" stroke="hsl(210, 100%, 13%)" name="AcuVital One" strokeWidth={2} />
                <Line type="monotone" dataKey="physiotrace" stroke="hsl(45, 80%, 45%)" name="PhysioTrace" strokeWidth={2} />
                <Line type="monotone" dataKey="twinsphere" stroke="hsl(210, 100%, 50%)" name="TwinSphere" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Drift Alerts */}
      <Card className="border-[hsl(var(--united-navy)/0.15)]">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Drift Detection Alerts</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {driftAlerts.map((alert) => (
            <div key={alert.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
              <AlertTriangle className={`h-4 w-4 mt-0.5 shrink-0 ${alert.severity === 'critical' ? 'text-red-500' : 'text-amber-500'}`} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{alert.model}</span>
                  <Badge variant={alert.severity === 'critical' ? 'destructive' : 'secondary'} className="text-[10px]">{alert.severity}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{alert.message}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{alert.date}</p>
              </div>
              <Button size="sm" variant="outline" className="text-red-600 shrink-0" onClick={() => togglePause(alert.model)}>
                <Pause className="mr-1 h-3 w-3" /> {paused.includes(alert.model) ? 'Resume' : 'Pause'}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Revalidation Schedule */}
      <Card className="border-[hsl(var(--united-navy)/0.15)]">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Scheduled Re-Validation</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {revalidations.map((rv) => (
            <div key={rv.model} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <div>
                <p className="text-sm font-medium">{rv.model}</p>
                <p className="text-xs text-muted-foreground">Due: {rv.dueDate}</p>
              </div>
              <Badge variant={rv.status === 'overdue' ? 'destructive' : 'secondary'}>{rv.status}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default PostDeploymentPage;
