
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Heart, 
  Footprints, 
  Flame, 
  Wind,
  Activity,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  AlertCircle,
  Waves,
  Brain,
  Loader2,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { useAppleHealthKit, AppleHealthDataType, ECGReading } from '@/hooks/useAppleHealthKit';
import { useAiEcg } from '@/hooks/useAiEcg';
import { formatDistanceToNow, format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
  color: string;
  lastUpdated?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  unit,
  icon,
  trend,
  trendValue,
  color,
  lastUpdated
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

export const AppleHealthDashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    loading,
    syncing,
    connection,
    healthData,
    ecgReadings,
    syncHealthData,
    fetchHealthData,
    getLatestValue,
    getAggregatedData
  } = useAppleHealthKit();

  const { handleEcgAnalysis, analyzing, analyses } = useAiEcg();

  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [analyzingEcgId, setAnalyzingEcgId] = useState<string | null>(null);
  const [analyzedEcgs, setAnalyzedEcgs] = useState<Record<string, any>>({});

  const handleTimeRangeChange = (value: string) => {
    setTimeRange(value as '24h' | '7d' | '30d');
    fetchHealthData(value as '24h' | '7d' | '30d');
  };

  // Analyze Apple Watch ECG with Forecura AI
  const handleAnalyzeEcg = async (ecg: ECGReading) => {
    setAnalyzingEcgId(ecg.id);
    try {
      const ecgData = {
        lead1: ecg.voltageMeasurements || generateMockEcgWaveform(ecg.samplingFrequency),
        samplingFrequency: ecg.samplingFrequency,
        duration: 30,
        source: 'apple_watch',
        appleClassification: ecg.classification,
        heartRate: ecg.heartRate,
        timestamp: ecg.timestamp,
        symptoms: ecg.symptoms
      };

      const result = await handleEcgAnalysis(ecgData, '1-lead', 'PyTorch-ECG-AppleWatch-v1.0');
      
      if (result) {
        setAnalyzedEcgs(prev => ({
          ...prev,
          [ecg.id]: result
        }));
      }
    } finally {
      setAnalyzingEcgId(null);
    }
  };

  // Generate mock ECG waveform for demo
  const generateMockEcgWaveform = (samplingFrequency: number): number[] => {
    const duration = 30; // seconds
    const samples = samplingFrequency * duration;
    const waveform: number[] = [];
    
    for (let i = 0; i < samples; i++) {
      const t = i / samplingFrequency;
      // Simulate ECG with P wave, QRS complex, T wave
      const heartbeat = Math.floor(t * 1.2) % 1 === 0;
      const phase = (t * 1.2) % 1;
      
      let value = 0;
      if (phase < 0.1) value = Math.sin(phase * 31.4) * 0.15; // P wave
      else if (phase > 0.15 && phase < 0.2) value = -0.1; // Q
      else if (phase > 0.2 && phase < 0.25) value = 1.0; // R
      else if (phase > 0.25 && phase < 0.3) value = -0.2; // S
      else if (phase > 0.35 && phase < 0.5) value = Math.sin((phase - 0.35) * 20.9) * 0.3; // T wave
      
      value += (Math.random() - 0.5) * 0.05; // Add noise
      waveform.push(value);
    }
    
    return waveform;
  };

  const heartRate = getLatestValue('heart_rate');
  const steps = getLatestValue('steps');
  const activeEnergy = getLatestValue('active_energy');
  const oxygen = getLatestValue('oxygen_saturation');
  const restingHR = getLatestValue('resting_heart_rate');
  const hrv = getLatestValue('heart_rate_variability');

  // Calculate totals
  const totalSteps = healthData
    .filter(d => d.type === 'steps')
    .reduce((sum, d) => sum + d.value, 0);
  
  const totalCalories = healthData
    .filter(d => d.type === 'active_energy')
    .reduce((sum, d) => sum + d.value, 0);

  // Prepare chart data
  const heartRateData = getAggregatedData('heart_rate', 'hourly');
  const stepsData = getAggregatedData('steps', 'hourly');
  const oxygenData = getAggregatedData('oxygen_saturation', 'hourly');

  if (!connection.isConnected) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Please connect your Apple Health account to view your health data.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Apple Health Data</h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Real-time health metrics from your Apple devices
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={timeRange} onValueChange={handleTimeRangeChange}>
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
          value={heartRate?.value || '--'}
          unit="bpm"
          icon={<Heart className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />}
          color="bg-red-500/10"
          trend="stable"
          trendValue="Normal"
          lastUpdated={heartRate?.timestamp}
        />
        <MetricCard
          title="Steps Today"
          value={totalSteps.toLocaleString()}
          unit="steps"
          icon={<Footprints className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />}
          color="bg-blue-500/10"
          trend="up"
          trendValue="+12%"
        />
        <MetricCard
          title="Active Energy"
          value={Math.round(totalCalories)}
          unit="kcal"
          icon={<Flame className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />}
          color="bg-orange-500/10"
          trend="up"
          trendValue="+8%"
        />
        <MetricCard
          title="Blood Oxygen"
          value={oxygen?.value ? oxygen.value.toFixed(1) : '--'}
          unit="%"
          icon={<Wind className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-500" />}
          color="bg-cyan-500/10"
          trend="stable"
          lastUpdated={oxygen?.timestamp}
        />
        <MetricCard
          title="Resting HR"
          value={restingHR?.value || '--'}
          unit="bpm"
          icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5 text-pink-500" />}
          color="bg-pink-500/10"
          lastUpdated={restingHR?.timestamp}
        />
        <MetricCard
          title="HRV"
          value={hrv?.value || '--'}
          unit="ms"
          icon={<Waves className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500" />}
          color="bg-purple-500/10"
          lastUpdated={hrv?.timestamp}
        />
      </div>

      {/* Charts */}
      <Tabs defaultValue="heart_rate" className="space-y-3 sm:space-y-4">
        <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
          <TabsList className="grid grid-cols-4 w-full min-w-[280px] max-w-md h-auto p-1">
            <TabsTrigger value="heart_rate" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">Heart Rate</TabsTrigger>
            <TabsTrigger value="steps" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">Steps</TabsTrigger>
            <TabsTrigger value="oxygen" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">SpO2</TabsTrigger>
            <TabsTrigger value="ecg" className="text-xs sm:text-sm min-h-[40px] touch-manipulation px-2">ECG</TabsTrigger>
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
                Heart rate measurements from Apple Watch
              </CardDescription>
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
              {heartRateData.length > 0 ? (
                <div className="h-52 sm:h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={heartRateData}>
                      <defs>
                        <linearGradient id="colorHr" x1="0" y1="0" x2="0" y2="1">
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
                        fill="url(#colorHr)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-6 sm:py-8 text-sm">No heart rate data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="steps">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Footprints className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                Step Count
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Steps tracked from iPhone and Apple Watch
              </CardDescription>
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
              {stepsData.length > 0 ? (
                <div className="h-52 sm:h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stepsData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(new Date(val), 'HH:mm')}
                        className="text-xs"
                        tick={{ fontSize: 10 }}
                      />
                      <YAxis className="text-xs" tick={{ fontSize: 10 }} width={35} />
                      <Tooltip 
                        labelFormatter={(val) => format(new Date(val), 'PPp')}
                        formatter={(value: number) => [`${value.toLocaleString()} steps`, 'Steps']}
                      />
                      <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-6 sm:py-8 text-sm">No step data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="oxygen">
          <Card>
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Wind className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-500" />
                Blood Oxygen (SpO2)
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Blood oxygen saturation from Apple Watch
              </CardDescription>
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
              {oxygenData.length > 0 ? (
                <div className="h-52 sm:h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={oxygenData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => format(new Date(val), 'HH:mm')}
                        className="text-xs"
                        tick={{ fontSize: 10 }}
                      />
                      <YAxis domain={[90, 100]} className="text-xs" tick={{ fontSize: 10 }} width={30} />
                      <Tooltip 
                        labelFormatter={(val) => format(new Date(val), 'PPp')}
                        formatter={(value: number) => [`${value.toFixed(1)}%`, 'SpO2']}
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#06b6d4"
                        strokeWidth={2}
                        dot={{ fill: '#06b6d4', r: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-6 sm:py-8 text-sm">No SpO2 data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ecg">
          <div className="space-y-3 sm:space-y-4">
            {/* AI ECG Analysis Info */}
            <Alert className="bg-primary/5 border-primary/20">
              <Brain className="h-4 w-4 text-primary flex-shrink-0" />
              <AlertDescription className="text-xs sm:text-sm">
                <span className="font-medium">Forecura AI ECG Analysis:</span> Send your Apple Watch 2-lead ECG recordings 
                to our PyTorch-powered AI for advanced rhythm analysis, anomaly detection, and clinical recommendations.
              </AlertDescription>
            </Alert>

            <Card>
              <CardHeader className="pb-2 sm:pb-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                      <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
                      2-Lead ECG Readings
                    </CardTitle>
                    <CardDescription className="text-xs sm:text-sm">
                      Electrocardiogram recordings from Apple Watch with AI analysis
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => navigate('/ai/ecg')} className="self-start min-h-[40px] touch-manipulation">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Full AI ECG
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {ecgReadings.length > 0 ? (
                  <div className="space-y-3 sm:space-y-4">
                    {ecgReadings.map((ecg) => {
                      const aiResult = analyzedEcgs[ecg.id];
                      const isAnalyzing = analyzingEcgId === ecg.id;
                      
                      return (
                        <div key={ecg.id} className="border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3">
                          {/* ECG Header */}
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge 
                                variant={ecg.classification === 'sinus_rhythm' ? 'default' : 'destructive'}
                                className={`${ecg.classification === 'sinus_rhythm' ? 'bg-green-500' : ''} text-xs`}
                              >
                                {ecg.classification === 'sinus_rhythm' ? 'Sinus Rhythm' : 
                                 ecg.classification === 'afib' ? 'AFib Detected' :
                                 ecg.classification === 'inconclusive' ? 'Inconclusive' : 'Low Recording'}
                              </Badge>
                              <span className="text-xs sm:text-sm text-muted-foreground">
                                {format(new Date(ecg.timestamp), 'PPp')}
                              </span>
                            </div>
                            <span className="font-medium text-sm sm:text-base">{ecg.heartRate} bpm</span>
                          </div>

                          {/* ECG Waveform Placeholder */}
                          <div className="h-16 sm:h-24 bg-muted rounded flex items-center justify-center relative overflow-hidden">
                            <div className="absolute inset-0 flex items-center">
                              {/* Simple ECG wave visualization */}
                              <svg viewBox="0 0 400 80" className="w-full h-full text-green-500 opacity-50">
                                <path
                                  d="M0,40 L30,40 L35,40 L40,35 L45,45 L50,20 L55,60 L60,35 L65,40 L100,40 L105,30 L115,50 L125,40 L200,40 L205,40 L210,35 L215,45 L220,20 L225,60 L230,35 L235,40 L300,40 L305,30 L315,50 L325,40 L400,40"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                />
                              </svg>
                            </div>
                            <p className="text-xs sm:text-sm text-muted-foreground z-10 bg-muted/80 px-2 py-1 rounded">
                              {ecg.samplingFrequency} Hz • 30s recording
                            </p>
                          </div>

                          {/* AI Analysis Button or Results */}
                          {aiResult ? (
                            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 flex-shrink-0" />
                                <span className="font-medium text-xs sm:text-sm">Forecura AI Analysis Complete</span>
                                <Badge variant="outline" className="ml-auto text-xs">
                                  {(aiResult.confidence_score * 100).toFixed(0)}% confidence
                                </Badge>
                              </div>
                              
                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 text-xs sm:text-sm">
                                <div>
                                  <p className="text-muted-foreground">Rhythm</p>
                                  <p className="font-medium truncate">{aiResult.rhythm_classification}</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground">Heart Rate</p>
                                  <p className="font-medium">{aiResult.heart_rate} bpm</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground">QRS Duration</p>
                                  <p className="font-medium">{aiResult.qrs_duration} ms</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground">QT Interval</p>
                                  <p className="font-medium">{aiResult.qt_interval} ms</p>
                                </div>
                              </div>

                              {aiResult.detailed_analysis && (
                                <p className="text-xs sm:text-sm text-muted-foreground">
                                  {aiResult.detailed_analysis}
                                </p>
                              )}

                              {aiResult.recommendations && aiResult.recommendations.length > 0 && (
                                <div>
                                  <p className="text-xs sm:text-sm font-medium mb-1">Recommendations:</p>
                                  <ul className="text-xs sm:text-sm text-muted-foreground list-disc list-inside space-y-0.5">
                                    {aiResult.recommendations.slice(0, 3).map((rec: string, i: number) => (
                                      <li key={i}>{rec}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          ) : (
                            <Button 
                              onClick={() => handleAnalyzeEcg(ecg)}
                              disabled={isAnalyzing}
                              className="w-full min-h-[44px] touch-manipulation text-xs sm:text-sm"
                              variant="outline"
                            >
                              {isAnalyzing ? (
                                <>
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  <span className="hidden sm:inline">Analyzing with Forecura AI...</span>
                                  <span className="sm:hidden">Analyzing...</span>
                                </>
                              ) : (
                                <>
                                  <Brain className="h-4 w-4 mr-2" />
                                  <span className="hidden sm:inline">Analyze with Forecura AI ECG</span>
                                  <span className="sm:hidden">Analyze with AI</span>
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-6 sm:py-8">
                    <Activity className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-muted-foreground mb-3 sm:mb-4" />
                    <p className="text-muted-foreground text-sm sm:text-base">No ECG recordings available</p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                      Record an ECG on your Apple Watch to see it here and analyze with Forecura AI
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent AI Analyses */}
            {analyses.filter(a => a.ecg_data?.source === 'apple_watch').length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5 text-primary" />
                    Recent AI ECG Analyses
                  </CardTitle>
                  <CardDescription>
                    Historical analyses of your Apple Watch ECGs
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {analyses
                      .filter(a => a.ecg_data?.source === 'apple_watch')
                      .slice(0, 5)
                      .map((analysis) => (
                        <div key={analysis.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <Activity className="h-4 w-4 text-green-500" />
                            <div>
                              <p className="font-medium">{analysis.rhythm_classification}</p>
                              <p className="text-xs text-muted-foreground">
                                {analysis.created_at && format(new Date(analysis.created_at), 'PPp')}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">{analysis.heart_rate} bpm</p>
                            <Badge variant="outline" className="text-xs">
                              {((analysis.confidence_score || 0) * 100).toFixed(0)}%
                            </Badge>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AppleHealthDashboard;
