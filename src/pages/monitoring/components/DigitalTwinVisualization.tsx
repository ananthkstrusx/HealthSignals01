/**
 * Digital Twin Visualization Component
 * Displays patient physiological state with predictions and baselines
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  Activity, 
  Brain, 
  Heart, 
  Thermometer, 
  Wind,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Clock,
  RefreshCw,
  History
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  ComposedChart
} from 'recharts';

interface DigitalTwinSnapshot {
  id: string;
  physiologyStateVector: {
    cardiovascular: {
      heartRate: number;
      bloodPressure: { systolic: number; diastolic: number };
      hrv?: number;
    };
    respiratory: {
      spo2: number;
      respiratoryRate: number;
    };
    metabolic: {
      glucose: number;
      temperature: number;
    };
  };
  baselineDeviations: Record<string, number>;
  riskPredictions: {
    '6h': number;
    '12h': number;
    '24h': number;
  };
  confidenceScore: number;
  snapshotTimestamp: string;
}

interface DigitalTwinVisualizationProps {
  patientId?: string;
  onRefresh?: () => void;
}

const getDeviationColor = (deviation: number) => {
  const absDeviation = Math.abs(deviation);
  if (absDeviation > 0.2) return 'text-destructive';
  if (absDeviation > 0.1) return 'text-yellow-500';
  return 'text-green-500';
};

const getDeviationIcon = (deviation: number) => {
  if (deviation > 0.05) return <TrendingUp className="h-4 w-4" />;
  if (deviation < -0.05) return <TrendingDown className="h-4 w-4" />;
  return <Minus className="h-4 w-4" />;
};

const VitalCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string | number;
  unit: string;
  deviation?: number;
  baseline?: number;
  status?: 'normal' | 'warning' | 'critical';
}> = ({ icon, label, value, unit, deviation, baseline, status = 'normal' }) => (
  <Card className={cn(
    "relative overflow-hidden",
    status === 'critical' && "border-destructive",
    status === 'warning' && "border-yellow-500"
  )}>
    <CardContent className="p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 text-muted-foreground">
          {icon}
          <span className="text-sm">{label}</span>
        </div>
        {deviation !== undefined && (
          <div className={cn("flex items-center gap-1", getDeviationColor(deviation))}>
            {getDeviationIcon(deviation)}
            <span className="text-xs">{(deviation * 100).toFixed(1)}%</span>
          </div>
        )}
      </div>
      <div className="mt-2">
        <span className="text-2xl font-bold">{value}</span>
        <span className="text-sm text-muted-foreground ml-1">{unit}</span>
      </div>
      {baseline && (
        <div className="text-xs text-muted-foreground mt-1">
          Baseline: {baseline} {unit}
        </div>
      )}
    </CardContent>
  </Card>
);

const RiskPredictionCard: React.FC<{
  predictions: { '6h': number; '12h': number; '24h': number };
}> = ({ predictions }) => {
  const getRiskColor = (score: number) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    if (score >= 40) return 'bg-orange-500';
    return 'bg-destructive';
  };

  return (
    <Card>
      <CardHeader className="py-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Activity className="h-4 w-4" />
          Stability Predictions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>6 Hours</span>
            <span className="font-medium">{predictions['6h']?.toFixed(0) || 'N/A'}</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className={cn("h-full rounded-full", getRiskColor(predictions['6h'] || 0))}
              style={{ width: `${predictions['6h'] || 0}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>12 Hours</span>
            <span className="font-medium">{predictions['12h']?.toFixed(0) || 'N/A'}</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className={cn("h-full rounded-full", getRiskColor(predictions['12h'] || 0))}
              style={{ width: `${predictions['12h'] || 0}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>24 Hours</span>
            <span className="font-medium">{predictions['24h']?.toFixed(0) || 'N/A'}</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className={cn("h-full rounded-full", getRiskColor(predictions['24h'] || 0))}
              style={{ width: `${predictions['24h'] || 0}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const DigitalTwinVisualization: React.FC<DigitalTwinVisualizationProps> = ({
  patientId,
  onRefresh
}) => {
  const [snapshot, setSnapshot] = useState<DigitalTwinSnapshot | null>(null);
  const [history, setHistory] = useState<DigitalTwinSnapshot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('current');
  const [patients, setPatients] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(patientId || null);

  // Fetch patients list if no patientId provided
  useEffect(() => {
    if (!patientId) {
      const fetchPatients = async () => {
        try {
          const { data } = await (supabase.from('monitoring_patient_admissions') as any)
            .select('patient_id, profiles:patient_id(first_name, last_name)')
            .eq('status', 'admitted')
            .limit(20);
          
          if (data) {
            setPatients(data.map((d: any) => ({
              id: d.patient_id,
              name: d.profiles ? `${d.profiles.first_name || ''} ${d.profiles.last_name || ''}`.trim() : 'Unknown'
            })));
            if (data.length > 0 && !selectedPatientId) {
              setSelectedPatientId(data[0].patient_id);
            }
          }
        } catch (error) {
          console.error('Error fetching patients:', error);
        }
      };
      fetchPatients();
    }
  }, [patientId]);

  useEffect(() => {
    const fetchDigitalTwin = async () => {
      if (!selectedPatientId && !patientId) {
        setIsLoading(false);
        return;
      }
      
      const targetPatientId = selectedPatientId || patientId;
      setIsLoading(true);
      try {
        // Fetch latest snapshot
        const { data: latest, error: latestError } = await supabase
          .from('monitoring_digital_twin_snapshots')
          .select('*')
          .eq('patient_id', targetPatientId)
          .order('snapshot_timestamp', { ascending: false })
          .limit(1)
          .single();

        if (latestError && latestError.code !== 'PGRST116') throw latestError;

        if (latest) {
          setSnapshot({
            id: latest.id,
            physiologyStateVector: latest.physiology_state_vector as any,
            baselineDeviations: latest.baseline_deviations as Record<string, number>,
            riskPredictions: latest.risk_predictions as any,
            confidenceScore: Number(latest.confidence_score),
            snapshotTimestamp: latest.snapshot_timestamp
          });
        } else {
          setSnapshot(null);
        }

        // Fetch history
        const { data: historyData } = await supabase
          .from('monitoring_digital_twin_snapshots')
          .select('*')
          .eq('patient_id', targetPatientId)
          .order('snapshot_timestamp', { ascending: false })
          .limit(24);

        if (historyData) {
          setHistory(historyData.map(d => ({
            id: d.id,
            physiologyStateVector: d.physiology_state_vector as any,
            baselineDeviations: d.baseline_deviations as Record<string, number>,
            riskPredictions: d.risk_predictions as any,
            confidenceScore: Number(d.confidence_score),
            snapshotTimestamp: d.snapshot_timestamp
          })));
        }
      } catch (error) {
        console.error('Error fetching digital twin:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDigitalTwin();
  }, [selectedPatientId, patientId]);

  const cardio = snapshot?.physiologyStateVector?.cardiovascular;
  const respiratory = snapshot?.physiologyStateVector?.respiratory;
  const metabolic = snapshot?.physiologyStateVector?.metabolic;

  // Prepare chart data from history
  const chartData = history.slice().reverse().map(h => ({
    time: format(new Date(h.snapshotTimestamp), 'HH:mm'),
    heartRate: h.physiologyStateVector?.cardiovascular?.heartRate,
    spo2: h.physiologyStateVector?.respiratory?.spo2,
    stability6h: h.riskPredictions?.['6h']
  }));

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="space-y-4 animate-pulse">
          <div className="h-8 bg-muted rounded w-1/3" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-muted rounded" />
            ))}
          </div>
        </div>
      </Card>
    );
  }

  if (!snapshot) {
    return (
      <Card className="p-6 text-center">
        <Brain className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <p className="text-muted-foreground">No Digital Twin data available</p>
        <p className="text-sm text-muted-foreground mt-1">
          Digital Twin will be created after sufficient monitoring data is collected
        </p>
        <Button variant="outline" className="mt-4" onClick={onRefresh}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="py-3 px-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            Digital Twin
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Patient selector when no patientId prop */}
            {!patientId && patients.length > 0 && (
              <select 
                className="text-sm border rounded px-2 py-1 bg-background"
                value={selectedPatientId || ''}
                onChange={(e) => setSelectedPatientId(e.target.value)}
              >
                {patients.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}
            {snapshot && (
              <>
                <Badge variant="outline" className="text-xs">
                  <Clock className="h-3 w-3 mr-1" />
                  {formatDistanceToNow(new Date(snapshot.snapshotTimestamp), { addSuffix: true })}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  Confidence: {(snapshot.confidenceScore * 100).toFixed(0)}%
                </Badge>
              </>
            )}
            <Button variant="ghost" size="sm" onClick={onRefresh}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-3 w-full max-w-md">
            <TabsTrigger value="current">Current State</TabsTrigger>
            <TabsTrigger value="predictions">Predictions</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="current" className="mt-4 space-y-4">
            {/* Cardiovascular */}
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
                <Heart className="h-4 w-4" /> Cardiovascular
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <VitalCard
                  icon={<Heart className="h-4 w-4" />}
                  label="Heart Rate"
                  value={cardio?.heartRate || 'N/A'}
                  unit="bpm"
                  deviation={snapshot.baselineDeviations?.heartRate}
                />
                <VitalCard
                  icon={<Activity className="h-4 w-4" />}
                  label="Blood Pressure"
                  value={cardio?.bloodPressure ? `${cardio.bloodPressure.systolic}/${cardio.bloodPressure.diastolic}` : 'N/A'}
                  unit="mmHg"
                />
                {cardio?.hrv && (
                  <VitalCard
                    icon={<Activity className="h-4 w-4" />}
                    label="HRV"
                    value={cardio.hrv}
                    unit="ms"
                  />
                )}
              </div>
            </div>

            {/* Respiratory */}
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
                <Wind className="h-4 w-4" /> Respiratory
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <VitalCard
                  icon={<Activity className="h-4 w-4" />}
                  label="SpO₂"
                  value={respiratory?.spo2 || 'N/A'}
                  unit="%"
                  deviation={snapshot.baselineDeviations?.spo2}
                  status={respiratory?.spo2 && respiratory.spo2 < 92 ? 'warning' : 'normal'}
                />
                <VitalCard
                  icon={<Wind className="h-4 w-4" />}
                  label="Respiratory Rate"
                  value={respiratory?.respiratoryRate || 'N/A'}
                  unit="/min"
                />
              </div>
            </div>

            {/* Metabolic */}
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
                <Thermometer className="h-4 w-4" /> Metabolic
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <VitalCard
                  icon={<Activity className="h-4 w-4" />}
                  label="Glucose"
                  value={metabolic?.glucose || 'N/A'}
                  unit="mg/dL"
                />
                <VitalCard
                  icon={<Thermometer className="h-4 w-4" />}
                  label="Temperature"
                  value={metabolic?.temperature || 'N/A'}
                  unit="°C"
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="predictions" className="mt-4">
            <div className="grid md:grid-cols-2 gap-4">
              <RiskPredictionCard predictions={snapshot.riskPredictions} />
              
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Baseline Deviations
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Object.entries(snapshot.baselineDeviations).length > 0 ? (
                    Object.entries(snapshot.baselineDeviations).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-sm capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                        <span className={cn("text-sm font-medium", getDeviationColor(value))}>
                          {value > 0 ? '+' : ''}{(value * 100).toFixed(1)}%
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No significant deviations</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="history" className="mt-4">
            {chartData.length > 1 ? (
              <div className="space-y-4">
                <Card className="p-4">
                  <h4 className="text-sm font-medium mb-4">Heart Rate Trend</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <ComposedChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="time" className="text-xs" />
                      <YAxis domain={['auto', 'auto']} className="text-xs" />
                      <Tooltip />
                      <ReferenceLine y={100} stroke="hsl(var(--destructive))" strokeDasharray="3 3" />
                      <ReferenceLine y={60} stroke="hsl(var(--destructive))" strokeDasharray="3 3" />
                      <Line 
                        type="monotone" 
                        dataKey="heartRate" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={2}
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </Card>

                <Card className="p-4">
                  <h4 className="text-sm font-medium mb-4">SpO₂ & Stability Trend</h4>
                  <ResponsiveContainer width="100%" height={200}>
                    <ComposedChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="time" className="text-xs" />
                      <YAxis yAxisId="left" domain={[85, 100]} className="text-xs" />
                      <YAxis yAxisId="right" orientation="right" domain={[0, 100]} className="text-xs" />
                      <Tooltip />
                      <ReferenceLine yAxisId="left" y={92} stroke="hsl(var(--destructive))" strokeDasharray="3 3" />
                      <Area 
                        yAxisId="right"
                        type="monotone" 
                        dataKey="stability6h" 
                        fill="hsl(var(--primary) / 0.2)" 
                        stroke="hsl(var(--primary))"
                        strokeWidth={1}
                      />
                      <Line 
                        yAxisId="left"
                        type="monotone" 
                        dataKey="spo2" 
                        stroke="hsl(var(--chart-2))" 
                        strokeWidth={2}
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </Card>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <History className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Insufficient history data</p>
                <p className="text-sm mt-1">More snapshots needed for trend visualization</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default DigitalTwinVisualization;
