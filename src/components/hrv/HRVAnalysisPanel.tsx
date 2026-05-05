/**
 * Forecura HRV Analysis Panel
 * Main component for HRV analysis display and management
 */

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Heart, Activity, TrendingUp, AlertCircle, CheckCircle, Clock, BarChart3 } from 'lucide-react';
import { ForecuraHRVService } from '@/services/hrv/forecuraHRVService';
import { HRVAnalysisResult } from '@/components/hrv/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { SimpleScanInterface } from '@/components/biomarkers/scan/SimpleScanInterface';

const HRVAnalysisPanel: React.FC = () => {
  const [hrvData, setHrvData] = useState<HRVAnalysisResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Live rPPG capture buffers (from camera)
  const [liveG, setLiveG] = useState<number[]>([]);
  const [estimatedFs, setEstimatedFs] = useState<number>(30);
  const lastSampleInfo = useRef<{ len: number; time: number }>({ len: 0, time: 0 });

  const handleODSignalsUpdate = (signals: { R?: number[]; G?: number[]; B?: number[]; Y?: number[] }) => {
    const now = Date.now();
    const currLen = signals.G?.length || 0;
    const prevLen = lastSampleInfo.current.len;
    const prevTime = lastSampleInfo.current.time;

    if (prevTime && currLen > prevLen) {
      const deltaSamples = currLen - prevLen;
      const deltaSec = (now - prevTime) / 1000;
      if (deltaSec > 0) {
        const instFs = deltaSamples / deltaSec;
        setEstimatedFs((prev) => Math.round(((prev || 30) * 0.7 + instFs * 0.3) * 10) / 10);
      }
    }

    lastSampleInfo.current = { len: currLen, time: now };
    setLiveG(signals.G || []);
  };

  const latestHRV = hrvData[0];

  useEffect(() => {
    loadHRVData();
  }, [user]);

  const loadHRVData = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    try {
      const data = await ForecuraHRVService.getUserHRVAnalyses(user.id, 30);
      setHrvData(data);
    } catch (error) {
      console.error('Failed to load HRV data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateSampleHRV = async () => {
    if (!user?.id) return;

    // Require real captured signal
    const fs = Math.max(1, Math.round(estimatedFs || 30));
    const minSeconds = 30; // minimum duration for reliable HRV
    const minSamples = fs * minSeconds;
    const maxWindowSeconds = 60; // cap window to last 60s
    const windowSamples = Math.min(liveG.length, fs * maxWindowSeconds);

    if (windowSamples < minSamples) {
      toast({
        title: "Need more signal",
        description: `Please run the camera scan and collect at least ${minSeconds}s of stable signal before generating analysis (have ${(liveG.length / fs).toFixed(1)}s).`,
        variant: "destructive"
      });
      return;
    }

    const rppg = liveG.slice(-windowSamples);

    setIsGenerating(true);
    try {
      const analysis = await ForecuraHRVService.analyzeHRV({
        rppgSignal: rppg,
        samplingRate: fs,
        age: 35,
        userEmail: user.email
      });

      const savedId = await ForecuraHRVService.saveHRVAnalysis(user.id, analysis);

      if (savedId) {
        await loadHRVData();
        toast({
          title: "HRV Analysis Complete",
          description: `Analysis generated from SpectraSense scan (${(windowSamples / fs).toFixed(0)}s @ ${fs}Hz).`,
        });
      }
    } catch (error) {
      console.error('Failed to generate HRV:', error);
      toast({
        title: "Analysis Failed",
        description: "Failed to generate HRV analysis from live signal. Please ensure stable lighting and face framing, then try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (status.includes('Excellent')) return 'bg-green-500';
    if (status.includes('Low') || status.includes('Risk')) return 'bg-red-500';
    if (status.includes('Stress')) return 'bg-orange-500';
    return 'bg-blue-500';
  };

  const getStatusVariant = (status: string): "default" | "destructive" | "secondary" | "outline" => {
    if (status.includes('Excellent')) return 'default';
    if (status.includes('Low') || status.includes('Risk')) return 'destructive';
    if (status.includes('Stress')) return 'secondary';
    return 'outline';
  };

  // Prepare trend data for charts
  const trendData = hrvData.slice(0, 14).reverse().map((item, index) => ({
    date: new Date(item.scanDate).toLocaleDateString(),
    sdnn: item.metrics.sdnn,
    rmssd: item.metrics.rmssd,
    lfHfRatio: item.metrics.lfHfRatio || 1.5,
    index
  }));

  // Live capture readiness
  const hasEnoughSignal = (liveG.length / Math.max(1, estimatedFs)) >= 30;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="flex items-center justify-center gap-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <p className="text-gray-500">Loading HRV analysis...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-red-500" />
                Forecura HRV Analysis
              </CardTitle>
              <CardDescription>
                Heart Rate Variability analysis with age-adjusted thresholds and clinical insights
              </CardDescription>
            </div>
            <Button 
              onClick={generateSampleHRV}
              disabled={isGenerating}
              className="flex items-center gap-2"
            >
              {isGenerating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Analyzing...
                </>
              ) : (
                <>
                  <Activity className="h-4 w-4" />
                  Generate Analysis
                </>
              )}
            </Button>
          </div>
        </CardHeader>
      </Card>

      {!latestHRV ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No HRV Data Available</h3>
            <p className="text-gray-500 mb-4">
              Generate your first HRV analysis to view detailed heart rate variability metrics
            </p>
            <Button onClick={generateSampleHRV} disabled={isGenerating}>
              {isGenerating ? 'Generating...' : 'Generate HRV Analysis'}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
            <TabsTrigger value="clinical">Clinical</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {/* HRV Status Widget */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>HRV Status</span>
                  <Badge variant={getStatusVariant(latestHRV.classification.overallStatus)}>
                    {latestHRV.classification.overallStatus}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{latestHRV.metrics.sdnn}</div>
                    <div className="text-sm text-gray-500">SDNN (ms)</div>
                    <Badge variant="outline" className="mt-1">
                      {latestHRV.classification.sdnnStatus}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{latestHRV.metrics.rmssd}</div>
                    <div className="text-sm text-gray-500">RMSSD (ms)</div>
                    <Badge variant="outline" className="mt-1">
                      {latestHRV.classification.rmssdStatus}
                    </Badge>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {latestHRV.metrics.lfHfRatio?.toFixed(2) || 'N/A'}
                    </div>
                    <div className="text-sm text-gray-500">LF/HF Ratio</div>
                    <Badge variant="outline" className="mt-1">
                      {latestHRV.classification.lfHfStatus}
                    </Badge>
                  </div>
                </div>
                
                {latestHRV.classification.ageAdjustedPercentile && (
                  <div className="mt-4 text-center">
                    <div className="text-sm text-gray-600 mb-2">
                      Age-Adjusted Percentile ({latestHRV.classification.ageGroup})
                    </div>
                    <Progress 
                      value={latestHRV.classification.ageAdjustedPercentile} 
                      className="w-full h-3"
                    />
                    <div className="text-sm text-gray-500 mt-1">
                      {latestHRV.classification.ageAdjustedPercentile}th percentile for your age group
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Patient Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Patient Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed">
                  {latestHRV.patientSummary}
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="metrics" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Time Domain Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Time Domain
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span>SDNN</span>
                      <span className="font-semibold">{latestHRV.metrics.sdnn} ms</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>RMSSD</span>
                      <span className="font-semibold">{latestHRV.metrics.rmssd} ms</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>pNN50</span>
                      <span className="font-semibold">{latestHRV.metrics.pnn50}%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Frequency Domain Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    Frequency Domain
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span>LF Power</span>
                      <span className="font-semibold">{latestHRV.metrics.lfPower || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>HF Power</span>
                      <span className="font-semibold">{latestHRV.metrics.hfPower || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>LF/HF Ratio</span>
                      <span className="font-semibold">{latestHRV.metrics.lfHfRatio?.toFixed(2) || 'N/A'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Non-linear Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle>Non-linear Metrics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span>SD1</span>
                      <span className="font-semibold">{latestHRV.metrics.sd1} ms</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>SD2</span>
                      <span className="font-semibold">{latestHRV.metrics.sd2} ms</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Quality Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle>Analysis Quality</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span>Confidence Score</span>
                        <span className="font-semibold">{(latestHRV.confidenceScore * 100).toFixed(0)}%</span>
                      </div>
                      <Progress value={latestHRV.confidenceScore * 100} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span>Signal Quality</span>
                        <span className="font-semibold">{(latestHRV.signalQuality * 100).toFixed(0)}%</span>
                      </div>
                      <Progress value={latestHRV.signalQuality * 100} className="h-2" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="trends" className="space-y-4">
            {trendData.length > 1 ? (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>SDNN & RMSSD Trends (14 days)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Line 
                          type="monotone" 
                          dataKey="sdnn" 
                          stroke="#3b82f6" 
                          strokeWidth={2}
                          name="SDNN (ms)"
                        />
                        <Line 
                          type="monotone" 
                          dataKey="rmssd" 
                          stroke="#10b981" 
                          strokeWidth={2}
                          name="RMSSD (ms)"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>LF/HF Ratio Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Area 
                          type="monotone" 
                          dataKey="lfHfRatio" 
                          stroke="#8b5cf6" 
                          fill="#8b5cf6" 
                          fillOpacity={0.3}
                          name="LF/HF Ratio"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Insufficient Trend Data</h3>
                  <p className="text-gray-500">
                    Generate more HRV analyses to view trend charts
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="clinical" className="space-y-4">
            {/* Clinical Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-blue-500" />
                  Clinical Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {latestHRV.clinicalRecommendations.map((recommendation, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{recommendation}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Processing Details */}
            <Card>
              <CardHeader>
                <CardTitle>Processing Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Algorithm Version:</span>
                    <span className="ml-2">{latestHRV.processingMetadata.algorithmVersion}</span>
                  </div>
                  <div>
                    <span className="font-medium">Peak Detection:</span>
                    <span className="ml-2">{latestHRV.processingMetadata.peakDetectionMethod}</span>
                  </div>
                  <div>
                    <span className="font-medium">Scan Duration:</span>
                    <span className="ml-2">{latestHRV.scanDuration}s</span>
                  </div>
                  <div>
                    <span className="font-medium">RR Intervals:</span>
                    <span className="ml-2">{latestHRV.rrIntervals.length}</span>
                  </div>
                  <div>
                    <span className="font-medium">Artifact Correction:</span>
                    <span className="ml-2">
                      {latestHRV.processingMetadata.artifactCorrectionApplied ? 'Applied' : 'Not Applied'}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium">Processed:</span>
                    <span className="ml-2">
                      {new Date(latestHRV.processingMetadata.processedAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default HRVAnalysisPanel;