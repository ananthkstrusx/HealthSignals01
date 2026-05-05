import React, { useState } from 'react';
import { BarChart3, Play, Pause, RotateCcw, CheckSquare } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface Model {
  id: string;
  product: string;
  name: string;
  version: string;
  status: 'active' | 'suspended' | 'rolled_back';
  overrideCount: number;
  flaggedCount: number;
  lastApproved: string;
}

const initialModels: Model[] = [
  { id: '1', product: 'AcuVital One', name: 'Signal Interpreter', version: 'v2.1.0', status: 'active', overrideCount: 4, flaggedCount: 1, lastApproved: '2026-02-15' },
  { id: '2', product: 'AcuVital One', name: 'Biomarker Estimator', version: 'v1.8.3', status: 'active', overrideCount: 2, flaggedCount: 0, lastApproved: '2026-02-10' },
  { id: '3', product: 'PhysioTrace™', name: 'Recovery Predictor', version: 'v1.4.0', status: 'active', overrideCount: 3, flaggedCount: 2, lastApproved: '2026-02-08' },
  { id: '4', product: 'PhysioTrace™', name: 'Mobility Analyzer', version: 'v1.2.1', status: 'suspended', overrideCount: 8, flaggedCount: 5, lastApproved: '2026-01-20' },
  { id: '5', product: 'TwinSphere', name: 'Risk Trajectory Engine', version: 'v1.2.0', status: 'active', overrideCount: 1, flaggedCount: 0, lastApproved: '2026-02-01' },
  { id: '6', product: 'TwinSphere', name: 'Scenario Simulator', version: 'v1.1.4', status: 'active', overrideCount: 2, flaggedCount: 1, lastApproved: '2026-01-25' },
];

const statusColors: Record<string, string> = { active: 'bg-emerald-100 text-emerald-800', suspended: 'bg-amber-100 text-amber-800', rolled_back: 'bg-red-100 text-red-800' };

const AccountabilityDashboardPage: React.FC = () => {
  const { toast } = useToast();
  const [models, setModels] = useState(initialModels);

  const updateStatus = (id: string, status: Model['status']) => {
    setModels((prev) => prev.map((m) => m.id === id ? { ...m, status } : m));
    toast({ title: 'Model updated', description: `Status changed to ${status}.` });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BarChart3 className="h-5 w-5 text-[hsl(var(--united-navy))]" />
        <h2 className="text-xl font-bold text-foreground">AI Accountability Dashboard</h2>
      </div>

      <p className="text-sm text-muted-foreground">Role: AI Accountability Officer / Clinical AI Steward — manage model lifecycle across all products.</p>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-3 text-center"><p className="text-2xl font-bold text-emerald-600">{models.filter(m => m.status === 'active').length}</p><p className="text-xs text-muted-foreground">Active</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center"><p className="text-2xl font-bold text-amber-600">{models.reduce((s, m) => s + m.overrideCount, 0)}</p><p className="text-xs text-muted-foreground">Overrides</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center"><p className="text-2xl font-bold text-red-600">{models.reduce((s, m) => s + m.flaggedCount, 0)}</p><p className="text-xs text-muted-foreground">Flagged</p></CardContent></Card>
      </div>

      {/* Model List */}
      {models.map((model) => (
        <Card key={model.id} className="border-[hsl(var(--united-navy)/0.15)]">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{model.name}</span>
                  <Badge variant="outline" className="text-[10px]">{model.product}</Badge>
                  <Badge className={`text-[10px] ${statusColors[model.status]}`}>{model.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {model.version} · Approved: {model.lastApproved} · Overrides: {model.overrideCount} · Flags: {model.flaggedCount}
                </p>
              </div>
              <div className="flex gap-1.5">
                {model.status !== 'active' && (
                  <Button size="sm" variant="outline" onClick={() => updateStatus(model.id, 'active')}>
                    <Play className="mr-1 h-3 w-3" /> Activate
                  </Button>
                )}
                {model.status === 'active' && (
                  <Button size="sm" variant="outline" className="text-amber-600" onClick={() => updateStatus(model.id, 'suspended')}>
                    <Pause className="mr-1 h-3 w-3" /> Suspend
                  </Button>
                )}
                <Button size="sm" variant="outline" className="text-red-600" onClick={() => updateStatus(model.id, 'rolled_back')}>
                  <RotateCcw className="mr-1 h-3 w-3" /> Rollback
                </Button>
                <Button size="sm" variant="outline" onClick={() => toast({ title: 'Sign-off recorded', description: `${model.name} ${model.version} approved.` })}>
                  <CheckSquare className="mr-1 h-3 w-3" /> Sign Off
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default AccountabilityDashboardPage;
