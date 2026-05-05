import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Moon, Activity, Heart, Thermometer, RefreshCw, Clock,
  TrendingUp, TrendingDown, Minus, Brain, Zap, Battery
} from 'lucide-react';
import { formatDistanceToNow, format, subDays } from 'date-fns';
import { ResponsiveContainer, AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, RadialBarChart, RadialBar } from 'recharts';

interface ScoreCardProps {
  title: string;
  score: number;
  subtitle: string;
  color: string;
  icon: React.ReactNode;
}

const ScoreCard: React.FC<ScoreCardProps> = ({ title, score, subtitle, color, icon }) => {
  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-500';
    if (score >= 70) return 'text-yellow-500';
    return 'text-red-500';
  };

  return (
    <Card>
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-center justify-between mb-2">
          <div className={`p-1.5 sm:p-2 rounded-lg ${color}`}>
            {icon}
          </div>
          <span className={`text-2xl sm:text-3xl font-bold ${getScoreColor(score)}`}>{score}</span>
        </div>
        <h3 className="font-semibold text-sm sm:text-base">{title}</h3>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
        <Progress value={score} className="mt-2 h-1.5" />
      </CardContent>
    </Card>
  );
};

interface MetricCardProps {
  title: string;
  value: string | number;
  unit: string;
  icon: React.ReactNode;
  color: string;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title, value, unit, icon, color, trend, trendValue
}) => {
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor = trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground';

  return (
    <Card>
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className={`p-1.5 sm:p-2 rounded-lg ${color}`}>
            {icon}
          </div>
          {trend && (
            <div className={`flex items-center gap-1 text-xs ${trendColor}`}>
              <TrendIcon className="h-3 w-3" />
              <span className="hidden xs:inline">{trendValue}</span>
            </div>
          )}
        </div>
        <div className="mt-2 sm:mt-3">
          <p className="text-lg sm:text-2xl font-bold">{value} <span className="text-xs sm:text-sm font-normal text-muted-foreground">{unit}</span></p>
          <p className="text-xs sm:text-sm text-muted-foreground truncate">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
};

const OuraRingDashboard: React.FC = () => {
  const [timeRange, setTimeRange] = useState('24h');
  const [syncing, setSyncing] = useState(false);

  // Mock data
  const sleepData = Array.from({ length: 7 }, (_, i) => ({
    date: subDays(new Date(), 6 - i).toISOString(),
    total: Math.random() * 2 + 6,
    deep: Math.random() * 1.5 + 0.5,
    rem: Math.random() * 1.5 + 1,
    light: Math.random() * 3 + 2
  }));

  const hrvData = Array.from({ length: 7 }, (_, i) => ({
    date: subDays(new Date(), 6 - i).toISOString(),
    value: Math.floor(Math.random() * 30) + 30
  }));

  const syncHealthData = async () => {
    setSyncing(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setSyncing(false);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Oura Ring Data</h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Sleep, readiness, and activity insights
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-28 sm:w-32 min-h-[40px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Last 24h</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={syncHealthData} disabled={syncing} className="min-h-[40px] touch-manipulation">
            <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
            <span className="hidden xs:inline">Sync</span>
          </Button>
        </div>
      </div>

      {/* Main Scores */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <ScoreCard
          title="Sleep Score"
          score={85}
          subtitle="Great sleep last night"
          color="bg-indigo-500/10"
          icon={<Moon className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-500" />}
        />
        <ScoreCard
          title="Readiness Score"
          score={78}
          subtitle="Ready for moderate activity"
          color="bg-green-500/10"
          icon={<Zap className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />}
        />
        <ScoreCard
          title="Activity Score"
          score={72}
          subtitle="Stay active today"
          color="bg-orange-500/10"
          icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />}
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
        <MetricCard
          title="Resting HR"
          value={52}
          unit="bpm"
          icon={<Heart className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />}
          color="bg-red-500/10"
          trend="stable"
          trendValue="Normal"
        />
        <MetricCard
          title="HRV"
          value={45}
          unit="ms"
          icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500" />}
          color="bg-purple-500/10"
          trend="up"
          trendValue="+5"
        />
        <MetricCard
          title="Body Temp"
          value="+0.2"
          unit="°C"
          icon={<Thermometer className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500" />}
          color="bg-amber-500/10"
          trend="stable"
        />
        <MetricCard
          title="Respiratory"
          value={14}
          unit="rpm"
          icon={<Brain className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-500" />}
          color="bg-cyan-500/10"
          trend="stable"
        />
      </div>

      {/* Charts */}
      <Tabs defaultValue="sleep" className="space-y-3 sm:space-y-4">
        <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
          <TabsList className="grid grid-cols-4 w-full min-w-[280px] max-w-md h-auto p-1">
            <TabsTrigger value="sleep" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">Sleep</TabsTrigger>
            <TabsTrigger value="readiness" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">Readiness</TabsTrigger>
            <TabsTrigger value="hrv" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">HRV</TabsTrigger>
            <TabsTrigger value="activity" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">Activity</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="sleep">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Moon className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-500" />
                Sleep Analysis
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Detailed sleep stages and quality metrics
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Sleep Duration Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
                  <div className="text-center p-3 bg-indigo-500/10 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold text-indigo-600">7h 32m</p>
                    <p className="text-xs text-muted-foreground">Total Sleep</p>
                  </div>
                  <div className="text-center p-3 bg-purple-500/10 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold text-purple-600">1h 45m</p>
                    <p className="text-xs text-muted-foreground">Deep Sleep</p>
                  </div>
                  <div className="text-center p-3 bg-cyan-500/10 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold text-cyan-600">2h 10m</p>
                    <p className="text-xs text-muted-foreground">REM Sleep</p>
                  </div>
                  <div className="text-center p-3 bg-blue-500/10 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold text-blue-600">88%</p>
                    <p className="text-xs text-muted-foreground">Efficiency</p>
                  </div>
                </div>

                {/* Sleep Chart */}
                <div className="h-52 sm:h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sleepData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(new Date(val), 'EEE')}
                        className="text-xs"
                        tick={{ fontSize: 10 }}
                      />
                      <YAxis className="text-xs" tick={{ fontSize: 10 }} width={25} />
                      <Tooltip 
                        labelFormatter={(val) => format(new Date(val), 'PPP')}
                        formatter={(value: number) => [`${value.toFixed(1)}h`, '']}
                      />
                      <Area type="monotone" dataKey="deep" stackId="1" stroke="#8b5cf6" fill="#8b5cf6" />
                      <Area type="monotone" dataKey="rem" stackId="1" stroke="#06b6d4" fill="#06b6d4" />
                      <Area type="monotone" dataKey="light" stackId="1" stroke="#3b82f6" fill="#3b82f6" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-wrap gap-3 justify-center text-xs">
                  <div className="flex items-center gap-1">
                    <span className="h-3 w-3 rounded bg-purple-500"></span>
                    <span>Deep</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="h-3 w-3 rounded bg-cyan-500"></span>
                    <span>REM</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="h-3 w-3 rounded bg-blue-500"></span>
                    <span>Light</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="readiness">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
                Readiness Contributors
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Factors affecting your daily readiness
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { label: 'Previous Night Sleep', value: 85, color: 'bg-indigo-500' },
                  { label: 'Sleep Balance', value: 78, color: 'bg-purple-500' },
                  { label: 'Previous Day Activity', value: 72, color: 'bg-orange-500' },
                  { label: 'Activity Balance', value: 80, color: 'bg-green-500' },
                  { label: 'Body Temperature', value: 90, color: 'bg-amber-500' },
                  { label: 'Resting Heart Rate', value: 88, color: 'bg-red-500' },
                  { label: 'HRV Balance', value: 75, color: 'bg-cyan-500' },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs sm:text-sm">
                      <span>{item.label}</span>
                      <span className="font-medium">{item.value}</span>
                    </div>
                    <Progress value={item.value} className="h-1.5" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hrv">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500" />
                HRV Trends
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Heart rate variability over time
              </CardDescription>
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
              <div className="h-52 sm:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={hrvData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(val) => format(new Date(val), 'EEE')}
                      className="text-xs"
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis domain={[20, 80]} className="text-xs" tick={{ fontSize: 10 }} width={25} />
                    <Tooltip 
                      labelFormatter={(val) => format(new Date(val), 'PPP')}
                      formatter={(value: number) => [`${value} ms`, 'HRV']}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      dot={{ fill: '#8b5cf6', r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />
                Daily Activity
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Movement and activity goals
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
                  <div className="text-center p-3 bg-orange-500/10 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold text-orange-600">7,842</p>
                    <p className="text-xs text-muted-foreground">Steps</p>
                  </div>
                  <div className="text-center p-3 bg-red-500/10 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold text-red-600">380</p>
                    <p className="text-xs text-muted-foreground">Calories</p>
                  </div>
                  <div className="text-center p-3 bg-green-500/10 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold text-green-600">35</p>
                    <p className="text-xs text-muted-foreground">Active Min</p>
                  </div>
                  <div className="text-center p-3 bg-blue-500/10 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold text-blue-600">5.2</p>
                    <p className="text-xs text-muted-foreground">km Walked</p>
                  </div>
                </div>

                <div className="border rounded-lg p-3">
                  <h4 className="font-medium text-sm mb-2">Activity Goal Progress</h4>
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span>Daily Goal</span>
                        <span>78%</span>
                      </div>
                      <Progress value={78} className="h-2" />
                    </div>
                    <p className="text-xs text-muted-foreground">Keep moving! 22% more to reach your daily goal.</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Ring Status */}
      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-muted rounded-lg">
                <Battery className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="font-medium text-sm sm:text-base">Oura Ring Gen 3</p>
                <p className="text-xs text-muted-foreground">Last synced: 5 minutes ago</p>
              </div>
            </div>
            <Badge variant="outline" className="text-green-600 border-green-500">
              85% Battery
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OuraRingDashboard;
