import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, AlertTriangle, CheckCircle, TrendingUp, BarChart3 } from 'lucide-react';
import { useSupportAnalytics } from '@/hooks/useSupportAnalytics';

const SLAEscalationPanel: React.FC = () => {
  const { metrics, loading } = useSupportAnalytics();

  if (loading || !metrics) {
    return <div className="flex items-center justify-center p-8 text-muted-foreground">Loading SLA data...</div>;
  }

  const slaTiers = [
    { name: 'Critical', response: '15 min', resolution: '2 hours', color: 'text-red-600 bg-red-50 dark:bg-red-900/20' },
    { name: 'High', response: '1 hour', resolution: '8 hours', color: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20' },
    { name: 'Medium', response: '4 hours', resolution: '24 hours', color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' },
    { name: 'Low', response: '24 hours', resolution: '72 hours', color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
  ];

  const escalationLevels = [
    { level: 0, label: 'Level 1 - Support', description: 'Initial support triage and response' },
    { level: 1, label: 'Level 2 - Technical', description: 'Platform technical specialists' },
    { level: 2, label: 'Level 3 - Engineering', description: 'Software engineering team' },
    { level: 3, label: 'Level 4 - Leadership', description: 'Operations leadership' },
  ];

  return (
    <div className="space-y-6">
      {/* SLA Overview */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Clock className="h-5 w-5 text-united-navy" />
            SLA Compliance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-united-navy">{metrics.slaComplianceRate}%</p>
              <p className="text-xs text-muted-foreground">Overall Compliance</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold">{metrics.avgResolutionHours}h</p>
              <p className="text-xs text-muted-foreground">Avg Resolution</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-red-600">{metrics.escalatedTickets}</p>
              <p className="text-xs text-muted-foreground">Escalated</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SLA Tiers */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">SLA Tier Definitions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {slaTiers.map(tier => (
              <div key={tier.name} className={`p-3 rounded-lg ${tier.color}`}>
                <h4 className="font-semibold text-sm mb-2">{tier.name}</h4>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between"><span>Response:</span><span className="font-medium">{tier.response}</span></div>
                  <div className="flex justify-between"><span>Resolution:</span><span className="font-medium">{tier.resolution}</span></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Escalation Levels */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4" /> Escalation Levels
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {escalationLevels.map(level => (
              <div key={level.level} className="flex items-center gap-3 p-3 rounded-lg border">
                <div className="w-8 h-8 rounded-full bg-united-navy text-white flex items-center justify-center text-sm font-bold">
                  {level.level + 1}
                </div>
                <div>
                  <p className="font-medium text-sm">{level.label}</p>
                  <p className="text-xs text-muted-foreground">{level.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SLAEscalationPanel;
