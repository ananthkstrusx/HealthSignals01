import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import { TrendingUp, BarChart3, Target, Gift, LucideIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import BehavioralAnalytics from '@/components/ai-nudging/BehavioralAnalytics';
import BehavioralNudgeCreator from '@/components/ai-nudging/BehavioralNudgeCreator';
import BehavioralRewardCreator from '@/components/ai-nudging/BehavioralRewardCreator';

type CompliancePanel = 'analytics' | 'nudges' | 'rewards';

interface PanelConfig {
  id: CompliancePanel;
  label: string;
  icon: LucideIcon;
}

const panels: PanelConfig[] = [
  { id: 'analytics', label: 'Behavioral Analytics', icon: BarChart3 },
  { id: 'nudges', label: 'Create Nudges', icon: Target },
  { id: 'rewards', label: 'Create Rewards', icon: Gift },
];

const SeniorComplianceMetrics: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [activePanel, setActivePanel] = useState<CompliancePanel>('analytics');

  const { data: complianceData = [], isLoading, refetch } = useQuery({
    queryKey: ['senior-compliance-metrics', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data: profile } = await supabase.from('profiles').select('organization_id').eq('id', user.id).single();
      if (!profile?.organization_id) return [];
      const { data, error } = await supabase.from('compliance_metrics').select('*').eq('organization_id', profile.organization_id).order('period_start', { ascending: false }).limit(10);
      if (error) { toast({ variant: "destructive", title: "Error fetching compliance data", description: error.message }); return []; }
      return data || [];
    }
  });

  const handleRefresh = () => { refetch(); toast({ title: "Data refreshed", description: "Compliance metrics have been updated" }); };

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;
    return (
      <Button key={panel.id} variant={isActive ? "default" : "outline"} size="sm" onClick={() => setActivePanel(panel.id)} className={cn("flex items-center gap-2 whitespace-nowrap", isActive && "bg-primary text-primary-foreground")}>
        <Icon className="h-4 w-4" /><span>{panel.label}</span>
      </Button>
    );
  };

  const renderPanel = () => {
    switch (activePanel) {
      case 'analytics':
        return (
          <div className="space-y-4">
            <BehavioralAnalytics />
            {complianceData.length > 0 && (
              <Card>
                <CardHeader><CardTitle>Senior Compliance Metrics</CardTitle><CardDescription>Compliance tracking for seniors in your care</CardDescription></CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {complianceData.map((metric) => (
                      <div key={metric.id} className="flex justify-between items-center p-3 border rounded">
                        <div><div className="font-medium">{metric.metric_name}</div><div className="text-sm text-muted-foreground">Period: {new Date(metric.period_start).toLocaleDateString()} - {new Date(metric.period_end).toLocaleDateString()}</div></div>
                        <div className="text-right"><div className="font-bold">{metric.current_value}%</div>{metric.target_value && <div className="text-sm text-muted-foreground">Target: {metric.target_value}%</div>}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        );
      case 'nudges':
        return <BehavioralNudgeCreator onNudgeCreated={refetch} />;
      case 'rewards':
        return <BehavioralRewardCreator onRewardCreated={refetch} />;
      default:
        return <BehavioralAnalytics />;
    }
  };

  if (isLoading) {
    return <Card><CardContent className="p-6"><div className="text-center text-muted-foreground">Loading behavioral compliance data...</div></CardContent></Card>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div><h2 className="text-2xl font-bold">Senior Care Compliance Dashboard</h2><p className="text-muted-foreground">Monitor compliance using evidence-based behavioral economics principles</p></div>
        <Button onClick={handleRefresh} variant="outline"><TrendingUp className="h-4 w-4 mr-2" />Refresh Data</Button>
      </div>

      {/* Panel Navigator */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-blue-600 uppercase tracking-wide"><BarChart3 className="h-3 w-3" />Compliance</div>
        <div className="flex flex-wrap gap-2">{panels.map(renderButton)}</div>
      </div>

      {/* Panel Content */}
      <div className="min-h-[300px]">{renderPanel()}</div>
    </div>
  );
};

export default SeniorComplianceMetrics;
