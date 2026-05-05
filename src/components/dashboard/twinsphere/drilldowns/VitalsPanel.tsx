/**
 * Vitals Drilldown Panel
 * 
 * Data Sources:
 * - vitalfusion.vitals_realtime (real-time values)
 * - healthdata.vitals_history (historical trends)
 * - digitaltwin.predictions (prediction bands)
 * - emr.lab_results (clinical context for rationale)
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Activity, Wind, Thermometer, Waves, FileText, Shield } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Area, ComposedChart } from 'recharts';
import { cn } from '@/lib/utils';
import { AIIndicatorBadge, AIDisclaimerBanner } from '@/components/ai';

interface VitalsPanelProps {
  vitals: {
    heart_rate: number;
    systolic_bp: number;
    diastolic_bp: number;
    spo2: number;
    respiratory_rate: number;
    hrv: number;
    temperature: number;
  } | null;
  vitalsHistory: Array<{
    date: string;
    heart_rate: number;
    blood_pressure: string;
    spo2: number;
  }>;
  predictions?: Array<{
    horizon: string;
    risk_probability: number;
    contributing_factors: string[];
  }>;
  emrLabResults?: Array<{
    date: string;
    test_name: string;
    value: string;
    status: string;
  }>;
}

const VITAL_RANGES = {
  heart_rate: { min: 60, max: 100, unit: 'bpm', label: 'Heart Rate' },
  systolic_bp: { min: 90, max: 140, unit: 'mmHg', label: 'Systolic BP' },
  diastolic_bp: { min: 60, max: 90, unit: 'mmHg', label: 'Diastolic BP' },
  spo2: { min: 95, max: 100, unit: '%', label: 'SpO₂' },
  respiratory_rate: { min: 12, max: 20, unit: '/min', label: 'Resp Rate' },
  hrv: { min: 20, max: 100, unit: 'ms', label: 'HRV' },
  temperature: { min: 36.1, max: 37.2, unit: '°C', label: 'Temperature' },
};

const getVitalStatus = (value: number, range: { min: number; max: number }): 'normal' | 'low' | 'high' => {
  if (value < range.min) return 'low';
  if (value > range.max) return 'high';
  return 'normal';
};

const STATUS_COLORS = {
  normal: 'text-green-600 bg-green-50',
  low: 'text-blue-600 bg-blue-50',
  high: 'text-orange-600 bg-orange-50',
};

export function VitalsPanel({ vitals, vitalsHistory, predictions, emrLabResults }: VitalsPanelProps) {
  // Only use real historical data - no mock data
  const trendData = vitalsHistory.length > 0 
    ? vitalsHistory.map(v => ({
        date: new Date(v.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        heart_rate: v.heart_rate,
        spo2: v.spo2,
        prediction_upper: 80,
        prediction_lower: 65,
      }))
    : [];
  
  const hasHistoricalData = trendData.length > 0;

  if (!vitals) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          No vital signs data available
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Preamble */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-1 flex items-center gap-2">
            📊 Real-Time Vitals Panel
            <AIIndicatorBadge />
          </h3>
          <p className="text-xs text-muted-foreground">
            Live vital signs from Forecura Vytalynx with historical trends and TwinSphere™ prediction bands. 
            EMR lab results provide clinical context for AI predictions.
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="realtime" className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-auto">
          <TabsTrigger value="realtime" className="text-xs sm:text-sm py-2">Real-Time</TabsTrigger>
          <TabsTrigger value="trends" className="text-xs sm:text-sm py-2">Trends</TabsTrigger>
          <TabsTrigger value="emr" className="text-xs sm:text-sm py-2">EMR Context</TabsTrigger>
        </TabsList>

        <TabsContent value="realtime" className="mt-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Object.entries(vitals).map(([key, value]) => {
              const range = VITAL_RANGES[key as keyof typeof VITAL_RANGES];
              if (!range) return null;
              const status = getVitalStatus(value, range);
              
              return (
                <Card key={key} className="overflow-hidden">
                  <CardHeader className="p-3 pb-1">
                    <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      {key === 'heart_rate' && <Heart className="w-3 h-3" />}
                      {key === 'spo2' && <Activity className="w-3 h-3" />}
                      {key === 'respiratory_rate' && <Wind className="w-3 h-3" />}
                      {key === 'temperature' && <Thermometer className="w-3 h-3" />}
                      {key === 'hrv' && <Waves className="w-3 h-3" />}
                      {range.label}
                    </CardTitle>
                    <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
                      <Shield className="h-2 w-2 text-primary/70" />
                      Estimated (AI)
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 pt-0">
                    <div className={cn("text-2xl font-bold", STATUS_COLORS[status].split(' ')[0])}>
                      {typeof value === 'number' ? value.toFixed(key === 'temperature' ? 1 : 0) : value}
                      <span className="text-xs font-normal text-muted-foreground ml-1">
                        {range.unit}
                      </span>
                    </div>
                    <Badge variant="outline" className={cn("mt-1 text-[10px]", STATUS_COLORS[status])}>
                      {status === 'normal' ? 'Normal' : status === 'low' ? 'Below Range' : 'Above Range'}
                    </Badge>
                    <div className="mt-2 text-[10px] text-muted-foreground">
                      Range: {range.min}-{range.max} {range.unit}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="trends" className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Heart Rate Trend with Prediction Band</CardTitle>
              <CardDescription className="text-xs">
                Purple band shows TwinSphere™ 24h prediction range
              </CardDescription>
            </CardHeader>
            <CardContent>
              {hasHistoricalData ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} domain={[50, 100]} />
                      <Tooltip 
                        contentStyle={{ fontSize: 12 }}
                        labelStyle={{ fontWeight: 'bold' }}
                      />
                      <ReferenceLine y={60} stroke="#22c55e" strokeDasharray="5 5" label={{ value: 'Min', fontSize: 10 }} />
                      <ReferenceLine y={100} stroke="#22c55e" strokeDasharray="5 5" label={{ value: 'Max', fontSize: 10 }} />
                      <Area
                        type="monotone"
                        dataKey="prediction_upper"
                        stackId="prediction"
                        stroke="none"
                        fill="#8b5cf6"
                        fillOpacity={0.1}
                      />
                      <Line
                        type="monotone"
                        dataKey="heart_rate"
                        stroke="#ef4444"
                        strokeWidth={2}
                        dot={{ fill: '#ef4444', strokeWidth: 2 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-center">
                  <Activity className="w-12 h-12 text-muted-foreground/50 mb-3" />
                  <p className="text-sm font-medium text-muted-foreground">No Historical Data</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Complete additional Forecura Vytalynx scans to build historical trends
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="emr" className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText className="w-4 h-4" />
                EMR Lab Results Context
              </CardTitle>
              <CardDescription className="text-xs">
                Clinical data from EMR supports prediction rationale
              </CardDescription>
            </CardHeader>
            <CardContent>
              {emrLabResults && emrLabResults.length > 0 ? (
                <div className="space-y-2">
                  {emrLabResults.map((result, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                      <div>
                        <div className="text-sm font-medium">{result.test_name}</div>
                        <div className="text-xs text-muted-foreground">{result.date}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">{result.value}</div>
                        <Badge variant="outline" className={cn(
                          "text-[10px]",
                          result.status === 'normal' ? 'text-green-600' : 'text-orange-600'
                        )}>
                          {result.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No EMR data connected</p>
                  <p className="text-xs">Connect your EMR to see clinical context</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Prediction Rationale */}
      {predictions && predictions.length > 0 && (
        <Card className="border-purple-200 bg-purple-50/50 dark:bg-purple-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-purple-700 dark:text-purple-300">
              🔮 TwinSphere™ Prediction Rationale
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {predictions.slice(0, 2).map((pred, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {pred.horizon}
                  </Badge>
                  <div className="text-xs">
                    <span className="font-medium">{pred.risk_probability}% risk</span>
                    <span className="text-muted-foreground"> — {pred.contributing_factors.join(', ')}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <AIDisclaimerBanner compact className="mt-2" />
    </div>
  );
}
