import { useState } from "react";
import { Cpu, Database, Wifi, Clock, AlertCircle, CheckCircle2, RefreshCw, FileQuestion } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";
import { useTwinSphere } from "../context/useTwinSphere";
import { useLongitudinalData } from "../hooks/useLongitudinalData";

interface TwinEngineDashboardProps {
  patientId: string;
}

interface DataSource {
  name: string;
  status: 'active' | 'inactive' | 'error';
  lastUpdate: string;
  confidence: number;
}

export function TwinEngineDashboard({ patientId }: TwinEngineDashboardProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { twinState, refreshAll, hasRealOrganData } = useTwinSphere();
  const longitudinal = useLongitudinalData(patientId);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshAll();
    setIsRefreshing(false);
  };

  // Build current state from real twin data
  const currentState = {
    vitals: {
      heartRate: twinState.vitals.heartRate !== null ? {
        value: twinState.vitals.heartRate,
        confidence: twinState.vitals.confidence ?? 0,
        unit: 'bpm'
      } : null,
      bloodPressure: twinState.vitals.bloodPressure ? {
        value: `${twinState.vitals.bloodPressure.systolic}/${twinState.vitals.bloodPressure.diastolic}`,
        confidence: twinState.vitals.confidence ?? 0,
        unit: 'mmHg'
      } : null,
      spo2: twinState.vitals.spo2 !== null ? {
        value: twinState.vitals.spo2,
        confidence: twinState.vitals.confidence ?? 0,
        unit: '%'
      } : null,
      respiratoryRate: twinState.vitals.respiratoryRate !== null ? {
        value: twinState.vitals.respiratoryRate,
        confidence: twinState.vitals.confidence ?? 0,
        unit: '/min'
      } : null,
      temperature: twinState.vitals.temperature !== null ? {
        value: twinState.vitals.temperature,
        confidence: twinState.vitals.confidence ?? 0,
        unit: '°C'
      } : null,
    },
    biomarkers: {
      hemoglobin: twinState.biomarkers.hemoglobin !== null ? {
        value: twinState.biomarkers.hemoglobin,
        confidence: twinState.biomarkers.confidence ?? 0,
        unit: 'g/dL'
      } : null,
      glucose: twinState.biomarkers.glucose !== null ? {
        value: twinState.biomarkers.glucose,
        confidence: twinState.biomarkers.confidence ?? 0,
        unit: 'mg/dL'
      } : null,
      cholesterol: twinState.biomarkers.cholesterol !== null ? {
        value: twinState.biomarkers.cholesterol,
        confidence: twinState.biomarkers.confidence ?? 0,
        unit: 'mg/dL'
      } : null,
    },
  };

  // Build data sources from actual connection status
  const dataSources: DataSource[] = [
    {
      name: 'VitalFusion AI',
      status: longitudinal.hasEnoughData ? 'active' : 'inactive',
      lastUpdate: longitudinal.latestScan?.timestamp
        ? new Date(longitudinal.latestScan.timestamp).toLocaleString()
        : 'No scans',
      confidence: longitudinal.latestScan?.qualityMetrics?.confidenceScore ?? 0,
    },
    {
      name: 'Laboratory Results',
      status: twinState.biomarkers.lastUpdated ? 'active' : 'inactive',
      lastUpdate: twinState.biomarkers.lastUpdated
        ? new Date(twinState.biomarkers.lastUpdated).toLocaleString()
        : 'No data',
      confidence: twinState.biomarkers.confidence ?? 0,
    },
    {
      name: 'FRDE Respiratory',
      status: twinState.respiratory?.lastUpdated ? 'active' : 'inactive',
      lastUpdate: twinState.respiratory?.lastUpdated
        ? new Date(twinState.respiratory.lastUpdated).toLocaleString()
        : 'Not connected',
      confidence: twinState.respiratory?.confidence ?? 0,
    },
  ];

  const getStatusIcon = (status: DataSource['status']) => {
    switch (status) {
      case 'active':
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.9) return 'text-emerald-600 dark:text-emerald-400';
    if (confidence >= 0.75) return 'text-amber-600 dark:text-amber-400';
    if (confidence > 0) return 'text-red-600 dark:text-red-400';
    return 'text-muted-foreground';
  };

  const renderMetricCard = (
    label: string,
    data: { value: number | string; confidence: number; unit: string } | null
  ) => {
    if (!data || data.confidence === 0) {
      return (
        <div className="p-2 sm:p-3 rounded-lg bg-muted/30 border border-dashed">
          <div className="text-xs text-muted-foreground mb-1">{label}</div>
          <div className="text-sm text-muted-foreground">--</div>
        </div>
      );
    }

    return (
      <div className="p-2 sm:p-3 rounded-lg bg-muted/50 border">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-muted-foreground">{label}</span>
          <span className={`text-xs ${getConfidenceColor(data.confidence)}`}>
            {Math.round(data.confidence * 100)}%
          </span>
        </div>
        <div className="text-base sm:text-lg font-semibold">
          {data.value} <span className="text-xs text-muted-foreground">{data.unit}</span>
        </div>
      </div>
    );
  };

  const hasAnyData = hasRealOrganData || longitudinal.hasEnoughData;

  return (
    <div className="space-y-4 sm:space-y-6">
      <TwinSphereSectionPreamble
        title="Twin Engine — State Representation"
        description="The Twin Engine maintains your canonical health state by fusing data from VitalFusion AI scans, laboratory results, and respiratory dynamics. This real-time state representation powers all predictions and simulations."
        details="Each metric shows its current value along with a confidence score (%) indicating measurement reliability. Confidence is calculated from sensor quality, temporal freshness, and cross-validation with other data sources. Green (≥90%) = High confidence, Yellow (75-89%) = Moderate, Red (<75%) = Low confidence."
        icon={<Cpu className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* State Representation */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Database className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
              Current State Vector
              {longitudinal.scanCount > 0 && (
                <Badge variant="outline" className="text-[10px] ml-1">
                  {longitudinal.scanCount} scans
                </Badge>
              )}
            </CardTitle>
            <button
              onClick={handleRefresh}
              className="p-2 rounded-lg hover:bg-muted transition-colors"
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!hasAnyData ? (
            <div className="text-center py-8 space-y-3">
              <FileQuestion className="h-12 w-12 mx-auto text-muted-foreground/50" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">No Data Available</p>
                <p className="text-xs text-muted-foreground/70">
                  Complete a VitalFusion AI scan to populate your health state
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Vitals Section */}
              <div>
                <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">Vitals</Badge>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
                  {renderMetricCard('Heart Rate', currentState.vitals.heartRate)}
                  {renderMetricCard('Blood Pressure', currentState.vitals.bloodPressure)}
                  {renderMetricCard('SpO2', currentState.vitals.spo2)}
                  {renderMetricCard('Resp. Rate', currentState.vitals.respiratoryRate)}
                  {renderMetricCard('Temperature', currentState.vitals.temperature)}
                </div>
              </div>

              {/* Biomarkers Section */}
              <div>
                <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">Biomarkers</Badge>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                  {renderMetricCard('Hemoglobin', currentState.biomarkers.hemoglobin)}
                  {renderMetricCard('Glucose', currentState.biomarkers.glucose)}
                  {renderMetricCard('Cholesterol', currentState.biomarkers.cholesterol)}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Data Source Status */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Wifi className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Data Sources
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {dataSources.map((source) => (
              <div
                key={source.name}
                className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-muted/30 border"
              >
                <div className="flex items-center gap-2 sm:gap-3">
                  {getStatusIcon(source.status)}
                  <span className="text-sm font-medium">{source.name}</span>
                </div>
                <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span className="hidden sm:inline">{source.lastUpdate}</span>
                    <span className="sm:hidden">{source.status === 'active' ? 'Active' : 'Inactive'}</span>
                  </div>
                  {source.confidence > 0 ? (
                    <div className="w-16 sm:w-20">
                      <Progress value={source.confidence * 100} className="h-1.5" />
                    </div>
                  ) : (
                    <Badge variant="outline" className="text-xs">Inactive</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
