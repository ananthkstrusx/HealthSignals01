import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  TrendingUp, 
  TrendingDown,
  Users,
  AlertTriangle,
  BarChart3
} from 'lucide-react';
import { useRespiratoryStats } from '@/hooks/useRespiratoryStats';
import { useRespiratorySessions } from '@/hooks/useRespiratorySessions';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { format, subDays, parseISO, startOfDay } from 'date-fns';

export const RespiratoryDashboard: React.FC = () => {
  const { stats, isLoading } = useRespiratoryStats();
  const { sessions } = useRespiratorySessions();

  // Generate trend data from actual sessions
  const trendData = useMemo(() => {
    const last7Days = Array.from({ length: 8 }, (_, i) => {
      const date = startOfDay(subDays(new Date(), 7 - i));
      return {
        date: format(date, 'EEE'),
        dateKey: format(date, 'yyyy-MM-dd'),
        respiratoryRate: null as number | null,
        breathDepth: null as number | null,
        regularity: null as number | null,
        sessionCount: 0
      };
    });

    // Aggregate session data by day
    sessions.forEach(session => {
      if (!session.ai_results || session.ai_results.length === 0) return;
      
      const sessionDate = format(startOfDay(parseISO(session.session_date)), 'yyyy-MM-dd');
      const dayData = last7Days.find(d => d.dateKey === sessionDate);
      
      if (dayData) {
        const result = session.ai_results[0];
        dayData.sessionCount++;
        
        // Calculate running averages
        if (result.respiratory_rate !== null) {
          dayData.respiratoryRate = dayData.respiratoryRate 
            ? (dayData.respiratoryRate + result.respiratory_rate) / 2
            : result.respiratory_rate;
        }
        if (result.breath_depth_index !== null) {
          const depthPercent = Math.round(result.breath_depth_index * 100);
          dayData.breathDepth = dayData.breathDepth
            ? (dayData.breathDepth + depthPercent) / 2
            : depthPercent;
        }
        if (result.breath_cycle_regularity !== null) {
          const regularityPercent = Math.round(result.breath_cycle_regularity * 100);
          dayData.regularity = dayData.regularity
            ? (dayData.regularity + regularityPercent) / 2
            : regularityPercent;
        }
      }
    });

    // Round values for display
    return last7Days.map(d => ({
      ...d,
      respiratoryRate: d.respiratoryRate ? Math.round(d.respiratoryRate) : null,
      breathDepth: d.breathDepth ? Math.round(d.breathDepth) : null,
      regularity: d.regularity ? Math.round(d.regularity) : null
    }));
  }, [sessions]);

  // Check if we have any data to display
  const hasData = trendData.some(d => d.respiratoryRate !== null);

  return (
    <div className="space-y-4">
      {/* Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          icon={Users}
          label="Total Patients"
          value={stats.totalPatients}
          trend={null}
        />
        <StatCard
          icon={Activity}
          label="Total Sessions"
          value={stats.totalSessions}
          trend={stats.recentSessions > 0 ? `+${stats.recentSessions} this week` : null}
          trendUp={true}
        />
        <StatCard
          icon={BarChart3}
          label="Avg Quality"
          value={`${stats.averageQualityScore}%`}
          trend={null}
        />
        <StatCard
          icon={AlertTriangle}
          label="High Risk"
          value={stats.highRiskCases}
          trend={null}
          highlight={stats.highRiskCases > 0}
        />
      </div>

      {/* Trend Charts */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Respiratory Rate Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              {hasData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="colorRR" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <YAxis 
                      domain={[10, 22]}
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="respiratoryRate" 
                      stroke="hsl(var(--primary))" 
                      fillOpacity={1}
                      fill="url(#colorRR)"
                      name="RR (bpm)"
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                  No session data available yet
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Breath Quality Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              {hasData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <YAxis 
                      domain={[60, 100]}
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="breathDepth" 
                      stroke="hsl(var(--chart-1))" 
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      name="Depth %"
                      connectNulls
                    />
                    <Line 
                      type="monotone" 
                      dataKey="regularity" 
                      stroke="hsl(var(--chart-2))" 
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      name="Regularity %"
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                  No session data available yet
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* FRDE Engine Info */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">FRDE™ Analysis Engine</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-3 gap-4 text-sm">
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="font-medium">Respiratory Rate</p>
              <p className="text-xs text-muted-foreground mt-1">
                Breaths per minute extracted from chest motion and audio signals
              </p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="font-medium">Breath Depth Index</p>
              <p className="text-xs text-muted-foreground mt-1">
                Relative depth of inhalation measured via waveform amplitude
              </p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="font-medium">Sound Classification</p>
              <p className="text-xs text-muted-foreground mt-1">
                AI detection of wheeze, crackle, and stridor patterns
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number | string;
  trend: string | null;
  trendUp?: boolean;
  highlight?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ 
  icon: Icon, 
  label, 
  value, 
  trend, 
  trendUp = false,
  highlight = false
}) => (
  <Card className={highlight ? 'border-yellow-500/50' : ''}>
    <CardContent className="p-4">
      <div className="flex items-center justify-between">
        <Icon className={`h-5 w-5 ${highlight ? 'text-yellow-500' : 'text-muted-foreground'}`} />
        {trend && (
          <Badge variant="secondary" className="text-xs">
            {trendUp ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
            {trend}
          </Badge>
        )}
      </div>
      <p className="text-2xl font-bold mt-2">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </CardContent>
  </Card>
);