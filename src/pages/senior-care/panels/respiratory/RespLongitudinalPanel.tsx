import { TrendingUp, Calendar, Moon, Sun, Activity, Globe } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function RespLongitudinalPanel() {
  // Mock trend data
  const trends = {
    coughFrequencyTrend: 'decreasing',
    respiratoryRateTrend: 'stable',
    rdiTrend: 'improving',
    riskLevelTrend: 'stable',
    weeklyStats: {
      avgRespRate: 15.5,
      avgRDI: 25,
      totalSessions: 7,
      avgQuality: 88
    },
    sessionTimeline: [
      { date: '2024-01-15', time: 'day', rdi: 28, respRate: 16 },
      { date: '2024-01-14', time: 'night', rdi: 32, respRate: 18 },
      { date: '2024-01-13', time: 'day', rdi: 25, respRate: 15 },
      { date: '2024-01-12', time: 'day', rdi: 30, respRate: 17 },
      { date: '2024-01-11', time: 'night', rdi: 35, respRate: 19 },
    ]
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving':
      case 'decreasing':
        return <TrendingUp className="h-4 w-4 text-green-500 rotate-180" />;
      case 'worsening':
      case 'increasing':
        return <TrendingUp className="h-4 w-4 text-red-500" />;
      default:
        return <Activity className="h-4 w-4 text-blue-500" />;
    }
  };

  const getTrendBadge = (trend: string) => {
    const colors: Record<string, string> = {
      improving: 'bg-green-100 text-green-700',
      decreasing: 'bg-green-100 text-green-700',
      stable: 'bg-blue-100 text-blue-700',
      worsening: 'bg-red-100 text-red-700',
      increasing: 'bg-red-100 text-red-700'
    };
    return <Badge className={colors[trend] || colors.stable}>{trend}</Badge>;
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-indigo-500/10 to-violet-500/10 border-indigo-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-indigo-600" />
                Timeline & Trends
              </CardTitle>
              <CardDescription>
                30-day respiratory trend analysis
              </CardDescription>
            </div>
            <Badge variant="outline" className="gap-1">
              <Calendar className="h-3 w-3" />
              Last 30 Days
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Trend Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">Cough Freq</span>
                  {getTrendIcon(trends.coughFrequencyTrend)}
                </div>
                {getTrendBadge(trends.coughFrequencyTrend)}
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">Resp Rate</span>
                  {getTrendIcon(trends.respiratoryRateTrend)}
                </div>
                {getTrendBadge(trends.respiratoryRateTrend)}
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">RDI</span>
                  {getTrendIcon(trends.rdiTrend)}
                </div>
                {getTrendBadge(trends.rdiTrend)}
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">Risk Level</span>
                  {getTrendIcon(trends.riskLevelTrend)}
                </div>
                {getTrendBadge(trends.riskLevelTrend)}
              </CardContent>
            </Card>
          </div>

          {/* Weekly Stats */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Weekly Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold">{trends.weeklyStats.avgRespRate}</p>
                  <p className="text-xs text-muted-foreground">Avg Resp Rate</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">{trends.weeklyStats.avgRDI}</p>
                  <p className="text-xs text-muted-foreground">Avg RDI</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">{trends.weeklyStats.totalSessions}</p>
                  <p className="text-xs text-muted-foreground">Sessions</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">{trends.weeklyStats.avgQuality}%</p>
                  <p className="text-xs text-muted-foreground">Avg Quality</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Session Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Recent Session Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {trends.sessionTimeline.map((session, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      {session.time === 'night' ? (
                        <Moon className="h-4 w-4 text-indigo-500" />
                      ) : (
                        <Sun className="h-4 w-4 text-yellow-500" />
                      )}
                      <span className="text-sm font-medium">{session.date}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span>RDI: <strong>{session.rdi}</strong></span>
                      <span>RR: <strong>{session.respRate}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* TwinSphere Integration Note */}
          <Card className="bg-purple-50/50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Globe className="h-6 w-6 text-purple-600" />
                <div>
                  <h4 className="font-semibold text-sm">TwinSphere™ Integration</h4>
                  <p className="text-xs text-muted-foreground">
                    Respiratory trends are automatically integrated into TwinSphere™ for comprehensive digital twin modeling.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}