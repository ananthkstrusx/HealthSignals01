/**
 * AcuVital One - Fresh Output Panel
 * 
 * Pure AcuVital schema - NO VitalFusion references
 * Displays scan results with BPV and TOI status
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, Activity, Droplets, Thermometer, Clock, Zap, TrendingUp, Shield } from 'lucide-react';
import { useAcuVitalScanResults, getAcuVitalLabel, getAcuVitalConfidenceLevel, type AcuVitalParameter, type AcuVitalValue } from '@/hooks/useAcuVitalScanResults';
import { BPVStatusCard } from '../ui/BPVStatusCard';
import { TOIConfidenceCard } from '../ui/TOIConfidenceCard';
import { Skeleton } from '@/components/ui/skeleton';

interface AcuVitalOutputPanelProps {
  userId: string | undefined;
  bpvValue?: number;
  toiConfidenceBoost?: number;
}

export function AcuVitalOutputPanel({ userId, bpvValue = 0, toiConfidenceBoost = 0 }: AcuVitalOutputPanelProps) {
  const { 
    outputs, 
    lastScanTime, 
    signalQuality, 
    convergenceStatus,
    scanCount,
    calibrationProgress,
    isCalibrated,
    isLoading 
  } = useAcuVitalScanResults(userId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  const vitalsParams: AcuVitalParameter[] = ['HEART_RATE', 'SYSTOLIC_BP', 'DIASTOLIC_BP', 'SPO2', 'RR', 'HRV', 'TEMPERATURE'];
  const metabolicParams: AcuVitalParameter[] = ['HEMOGLOBIN', 'HBA1C', 'GLUCOSE', 'CHOLESTEROL'];

  const formatTimestamp = (ts: string | null) => {
    if (!ts) return 'No scan yet';
    const date = new Date(ts);
    return date.toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  return (
    <div className="space-y-4">
      {/* Header with Timestamp */}
      <Card className="border-primary/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              AcuVital One - Scan Results
            </CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              {formatTimestamp(lastScanTime)}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {/* Signal Quality Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="p-3 bg-muted/50 rounded-lg text-center">
              <div className="text-xs text-muted-foreground mb-1">SQI</div>
              <div className="text-lg font-semibold">
                {signalQuality !== null ? (signalQuality * 100).toFixed(0) + '%' : '--'}
              </div>
            </div>
            <BPVStatusCard bpvValue={bpvValue} />
            <TOIConfidenceCard toiBoost={toiConfidenceBoost} />
            <div className="p-3 bg-muted/50 rounded-lg text-center">
              <div className="text-xs text-muted-foreground mb-1">Convergence</div>
              <div className="text-lg font-semibold capitalize">
                {convergenceStatus || 'Pending'}
              </div>
            </div>
          </div>

          {/* Calibration Progress */}
          <div className="flex items-center gap-2 mb-2 text-sm">
            <Shield className="h-4 w-4 text-primary" />
            <span>Calibration: {scanCount}/{10} scans</span>
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all" 
                style={{ width: `${calibrationProgress}%` }} 
              />
            </div>
            {isCalibrated && <Badge variant="default" className="text-xs">Calibrated</Badge>}
          </div>
        </CardContent>
      </Card>

      {/* Vitals Section */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Heart className="h-4 w-4 text-red-500" />
            Vitals
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {vitalsParams.map(param => {
              const data = outputs.get(param);
              return (
                <OutputTile
                  key={param}
                  label={getAcuVitalLabel(param)}
                  data={data}
                  icon={getParamIcon(param)}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Metabolic Section */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Droplets className="h-4 w-4 text-blue-500" />
            Metabolic Biomarkers (Core 4)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {metabolicParams.map(param => {
              const data = outputs.get(param);
              return (
                <OutputTile
                  key={param}
                  label={getAcuVitalLabel(param)}
                  data={data}
                  icon={getParamIcon(param)}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <p className="text-xs text-muted-foreground text-center italic">
        AI Estimate – Not for Diagnostics. Results are screening-only and require clinical confirmation.
      </p>
    </div>
  );
}

interface OutputTileProps {
  label: string;
  data: AcuVitalValue | undefined;
  icon: React.ReactNode;
}

function OutputTile({ label, data, icon }: OutputTileProps) {
  const hasData = data && !data.isSuppressed && data.value !== null;
  const confidenceLevel = data ? getAcuVitalConfidenceLevel(data.confidence) : 'low';
  
  const getBandColor = (band: string) => {
    switch (band) {
      case 'Low': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Normal': return 'bg-green-100 text-green-800 border-green-200';
      case 'Moderate': return 'bg-green-100 text-green-800 border-green-200';
      case 'Elevated': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'High': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="p-3 rounded-lg border bg-card hover:shadow-sm transition-shadow">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-muted-foreground">{icon}</span>
        <span className="text-xs font-medium truncate">{label}</span>
      </div>
      
      {hasData ? (
        <>
          <div className={`text-xs px-2 py-0.5 rounded mb-1.5 inline-block ${getBandColor(data.riskBand)}`}>
            {data.riskBand}
          </div>
          <div className="text-sm font-semibold">{data.displayRange}</div>
          <div className="flex items-center gap-1 mt-1">
            <Badge 
              variant={confidenceLevel === 'high' || confidenceLevel === 'good' ? 'default' : 'secondary'} 
              className="text-xs h-5"
            >
              {Math.round(data.confidence * 100)}%
            </Badge>
            {data.isCalibrated && (
              <Badge variant="outline" className="text-xs h-5 border-blue-500 text-blue-600">
                ML
              </Badge>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="text-xs text-muted-foreground">Indeterminate</div>
          <div className="text-sm text-muted-foreground">Awaiting scan</div>
        </>
      )}
    </div>
  );
}

function getParamIcon(param: AcuVitalParameter): React.ReactNode {
  const iconClass = "h-3.5 w-3.5";
  switch (param) {
    case 'HEART_RATE': return <Heart className={iconClass} />;
    case 'HRV': return <Activity className={iconClass} />;
    case 'RR': return <Activity className={iconClass} />;
    case 'SYSTOLIC_BP':
    case 'DIASTOLIC_BP': return <Zap className={iconClass} />;
    case 'SPO2': return <Droplets className={iconClass} />;
    case 'TEMPERATURE': return <Thermometer className={iconClass} />;
    case 'HEMOGLOBIN': return <Droplets className={iconClass} />;
    case 'GLUCOSE': return <TrendingUp className={iconClass} />;
    default: return <Activity className={iconClass} />;
  }
}

export default AcuVitalOutputPanel;
