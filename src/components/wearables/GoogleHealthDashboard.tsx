import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  Heart, Footprints, Flame, Moon, Activity, RefreshCw, Clock,
  TrendingUp, TrendingDown, Minus, Dumbbell, Zap
} from 'lucide-react';
import { formatDistanceToNow, format, subDays } from 'date-fns';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit: string;
  icon: React.ReactNode;
  color: string;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
  lastUpdated?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title, value, unit, icon, color, trend, trendValue, lastUpdated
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
        {lastUpdated && (
          <p className="text-xs text-muted-foreground mt-1.5 sm:mt-2 flex items-center gap-1">
            <Clock className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">{formatDistanceToNow(new Date(lastUpdated), { addSuffix: true })}</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
};

const GoogleHealthDashboard: React.FC = () => {
  const [timeRange, setTimeRange] = useState('24h');
  const [syncing, setSyncing] = useState(false);

  // Generate mock data
  const generateChartData = (days: number) => {
    return Array.from({ length: days * 24 }, (_, i) => ({
      date: subDays(new Date(), days - Math.floor(i / 24)).toISOString(),
      value: Math.floor(Math.random() * 40) + 60
    }));
  };

  const heartRateData = generateChartData(1);
  const stepsData = Array.from({ length: 7 }, (_, i) => ({
    date: subDays(new Date(), 6 - i).toISOString(),
    value: Math.floor(Math.random() * 5000) + 5000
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
          <h2 className="text-xl sm:text-2xl font-bold">Google Health Data</h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Health metrics from Google Fit and Health Connect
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

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-4">
        <MetricCard
          title="Heart Rate"
          value={72}
          unit="bpm"
          icon={<Heart className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />}
          color="bg-red-500/10"
          trend="stable"
          trendValue="Normal"
          lastUpdated={new Date().toISOString()}
        />
        <MetricCard
          title="Steps Today"
          value="8,432"
          unit="steps"
          icon={<Footprints className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />}
          color="bg-blue-500/10"
          trend="up"
          trendValue="+15%"
        />
        <MetricCard
          title="Calories"
          value={520}
          unit="kcal"
          icon={<Flame className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />}
          color="bg-orange-500/10"
          trend="up"
          trendValue="+8%"
        />
        <MetricCard
          title="Sleep"
          value="7h 23m"
          unit=""
          icon={<Moon className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-500" />}
          color="bg-indigo-500/10"
          trend="stable"
        />
        <MetricCard
          title="Heart Points"
          value={42}
          unit="pts"
          icon={<Zap className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" />}
          color="bg-yellow-500/10"
          trend="up"
          trendValue="+5"
        />
        <MetricCard
          title="Workouts"
          value={3}
          unit="this week"
          icon={<Dumbbell className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />}
          color="bg-green-500/10"
        />
      </div>

      {/* Charts */}
      <Tabs defaultValue="heart_rate" className="space-y-3 sm:space-y-4">
        <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
          <TabsList className="grid grid-cols-4 w-full min-w-[280px] max-w-md h-auto p-1">
            <TabsTrigger value="heart_rate" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">Heart Rate</TabsTrigger>
            <TabsTrigger value="steps" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">Steps</TabsTrigger>
            <TabsTrigger value="sleep" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">Sleep</TabsTrigger>
            <TabsTrigger value="activity" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">Activity</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="heart_rate">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Heart className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
                Heart Rate Trends
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Heart rate from Google Fit connected devices
              </CardDescription>
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
              <div className="h-52 sm:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={heartRateData}>
                    <defs>
                      <linearGradient id="colorHrGoogle" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(val) => format(new Date(val), 'HH:mm')}
                      className="text-xs"
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis domain={[40, 140]} className="text-xs" tick={{ fontSize: 10 }} width={30} />
                    <Tooltip 
                      labelFormatter={(val) => format(new Date(val), 'PPp')}
                      formatter={(value: number) => [`${value} bpm`, 'Heart Rate']}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#ef4444"
                      fill="url(#colorHrGoogle)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="steps">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Footprints className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                Weekly Steps
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Step count over the past week
              </CardDescription>
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
              <div className="h-52 sm:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stepsData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(val) => format(new Date(val), 'EEE')}
                      className="text-xs"
                      tick={{ fontSize: 10 }}
                    />
                    <YAxis className="text-xs" tick={{ fontSize: 10 }} width={35} />
                    <Tooltip 
                      labelFormatter={(val) => format(new Date(val), 'PPP')}
                      formatter={(value: number) => [`${value.toLocaleString()} steps`, 'Steps']}
                    />
                    <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sleep">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Moon className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-500" />
                Sleep Tracking
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Sleep duration and quality from Google Fit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 sm:space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold">7h 23m</p>
                    <p className="text-xs text-muted-foreground">Total Sleep</p>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold">85%</p>
                    <p className="text-xs text-muted-foreground">Efficiency</p>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold">11:30 PM</p>
                    <p className="text-xs text-muted-foreground">Bedtime</p>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <p className="text-lg sm:text-2xl font-bold">6:53 AM</p>
                    <p className="text-xs text-muted-foreground">Wake Time</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
                Activity Summary
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Daily activity and exercise tracking
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 sm:space-y-4">
                <div className="grid grid-cols-2 gap-2 sm:gap-4">
                  <div className="p-3 border rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm font-medium">Heart Points</span>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold">42 <span className="text-sm font-normal text-muted-foreground">/ 150 goal</span></p>
                  </div>
                  <div className="p-3 border rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Dumbbell className="h-4 w-4 text-green-500" />
                      <span className="text-sm font-medium">Active Time</span>
                    </div>
                    <p className="text-xl sm:text-2xl font-bold">45 <span className="text-sm font-normal text-muted-foreground">min</span></p>
                  </div>
                </div>
                
                <div className="border rounded-lg p-3">
                  <h4 className="font-medium text-sm mb-2">Recent Workouts</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Morning Run</span>
                      <Badge variant="outline">32 min</Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Cycling</span>
                      <Badge variant="outline">45 min</Badge>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GoogleHealthDashboard;
