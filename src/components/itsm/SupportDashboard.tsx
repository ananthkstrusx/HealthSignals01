import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, Clock, TrendingUp, BarChart3, Users } from 'lucide-react';
import { useSupportAnalytics } from '@/hooks/useSupportAnalytics';

const SupportDashboard: React.FC = () => {
  const { metrics, loading } = useSupportAnalytics();

  if (loading || !metrics) {
    return <div className="flex items-center justify-center p-8 text-muted-foreground">Loading dashboard...</div>;
  }

  const kpiCards = [
    { label: 'Open Tickets', value: metrics.openTickets, icon: AlertTriangle, color: 'text-yellow-600', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
    { label: 'In Progress', value: metrics.inProgressTickets, icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
    { label: 'Resolved', value: metrics.resolvedTickets, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
    { label: 'Escalated', value: metrics.escalatedTickets, icon: TrendingUp, color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-900/20' },
    { label: 'Critical', value: metrics.criticalTickets, icon: AlertTriangle, color: 'text-red-700', bg: 'bg-red-50 dark:bg-red-900/20' },
    { label: 'SLA Compliance', value: `${metrics.slaComplianceRate}%`, icon: BarChart3, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className={kpi.bg}>
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Icon className={`h-4 w-4 ${kpi.color}`} />
                  <span className="text-xs text-muted-foreground font-medium">{kpi.label}</span>
                </div>
                <p className={`text-xl sm:text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* By Category */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4" /> By Category
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(metrics.ticketsByCategory).map(([cat, count]) => (
              <div key={cat} className="flex items-center justify-between text-sm">
                <span className="capitalize">{cat.replace(/_/g, ' ')}</span>
                <Badge variant="secondary">{count}</Badge>
              </div>
            ))}
            {Object.keys(metrics.ticketsByCategory).length === 0 && (
              <p className="text-xs text-muted-foreground">No tickets yet</p>
            )}
          </CardContent>
        </Card>

        {/* By Priority */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> By Priority
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(metrics.ticketsByPriority).map(([pri, count]) => (
              <div key={pri} className="flex items-center justify-between text-sm">
                <span>{pri}</span>
                <Badge variant={pri === 'Highest' || pri === 'critical' ? 'destructive' : 'secondary'}>{count}</Badge>
              </div>
            ))}
            {Object.keys(metrics.ticketsByPriority).length === 0 && (
              <p className="text-xs text-muted-foreground">No tickets yet</p>
            )}
          </CardContent>
        </Card>

        {/* By Team */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Users className="h-4 w-4" /> By Team
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(metrics.ticketsByTeam).map(([team, count]) => (
              <div key={team} className="flex items-center justify-between text-sm">
                <span className="capitalize">{team.replace(/_/g, ' ')}</span>
                <Badge variant="outline">{count}</Badge>
              </div>
            ))}
            {Object.keys(metrics.ticketsByTeam).length === 0 && (
              <p className="text-xs text-muted-foreground">No tickets yet</p>
            )}
          </CardContent>
        </Card>

        {/* Avg Resolution */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4" /> Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span>Avg Resolution Time</span>
              <span className="font-semibold">{metrics.avgResolutionHours}h</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span>Total Tickets</span>
              <span className="font-semibold">{metrics.totalTickets}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span>SLA Compliance</span>
              <span className="font-semibold">{metrics.slaComplianceRate}%</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SupportDashboard;
