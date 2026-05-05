import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, BarChart3, Clock, Users, Target } from 'lucide-react';
import { useSupportAnalytics } from '@/hooks/useSupportAnalytics';

const SupportAnalytics: React.FC = () => {
  const { metrics, loading } = useSupportAnalytics();

  if (loading || !metrics) {
    return <div className="flex items-center justify-center p-8 text-muted-foreground">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <BarChart3 className="h-5 w-5 mx-auto mb-1 text-united-navy" />
            <p className="text-2xl font-bold">{metrics.totalTickets}</p>
            <p className="text-xs text-muted-foreground">Total Tickets</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Target className="h-5 w-5 mx-auto mb-1 text-emerald-600" />
            <p className="text-2xl font-bold">{metrics.slaComplianceRate}%</p>
            <p className="text-xs text-muted-foreground">SLA Compliance</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Clock className="h-5 w-5 mx-auto mb-1 text-blue-600" />
            <p className="text-2xl font-bold">{metrics.avgResolutionHours}h</p>
            <p className="text-xs text-muted-foreground">Avg Resolution</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <TrendingUp className="h-5 w-5 mx-auto mb-1 text-red-600" />
            <p className="text-2xl font-bold">{metrics.escalatedTickets}</p>
            <p className="text-xs text-muted-foreground">Escalations</p>
          </CardContent>
        </Card>
      </div>

      {/* 7-Day Trend */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4" /> 7-Day Ticket Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-2 h-32">
            {metrics.recentTrend.map(day => {
              const maxCount = Math.max(...metrics.recentTrend.map(d => d.count), 1);
              const height = Math.max((day.count / maxCount) * 100, 4);
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs font-medium">{day.count}</span>
                  <div className="w-full bg-united-navy rounded-t" style={{ height: `${height}%` }} />
                  <span className="text-[10px] text-muted-foreground">{new Date(day.date).toLocaleDateString('en', { weekday: 'short' })}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Status Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">By Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(metrics.ticketsByStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between text-sm">
                <span>{status}</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-united-navy rounded-full" style={{ width: `${metrics.totalTickets ? (count / metrics.totalTickets) * 100 : 0}%` }} />
                  </div>
                  <Badge variant="secondary" className="text-xs">{count}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">By Category</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(metrics.ticketsByCategory).map(([cat, count]) => (
              <div key={cat} className="flex items-center justify-between text-sm">
                <span className="capitalize truncate max-w-[150px]">{cat.replace(/_/g, ' ')}</span>
                <Badge variant="outline" className="text-xs">{count}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SupportAnalytics;
