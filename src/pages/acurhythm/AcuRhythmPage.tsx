import React, { useState, useCallback, useMemo } from 'react';
import { HeartPulse, RefreshCw, Brain, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ConfidenceGauge } from '@/components/acurhythm/ConfidenceGauge';
import { RhythmStatusCard } from '@/components/acurhythm/RhythmStatusCard';
import { AfibRiskCard } from '@/components/acurhythm/AfibRiskCard';
import { VariabilityTrendChart } from '@/components/acurhythm/VariabilityTrendChart';
import { MiniWaveform } from '@/components/acurhythm/MiniWaveform';
import { generateResultFromScanData } from '@/services/acurhythm/acuRhythmConfidenceEngine';
import { ACURHYTHM_DISCLAIMER } from '@/components/acurhythm/types';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';
import { useAcuVitalDatabaseFallback } from '@/hooks/acuvital/useAcuVitalDatabaseFallback';
import { useAuth } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';

const AcuRhythmPage: React.FC = () => {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const queryClient = useQueryClient();

  // Priority 1: Zustand store
  const storeVitals = useAcuVitalDataStore((s) => s.latestScan?.vitals);
  const storeSQI = useAcuVitalDataStore((s) => s.latestScan?.signalQualityScore);
  const storeTimestamp = useAcuVitalDataStore((s) => s.latestScan?.timestamp);

  // Priority 2: DB fallback
  const { vitals: dbVitals, signalQuality: dbSQI, timestamp: dbTimestamp, isLoading } = useAcuVitalDatabaseFallback(user?.id);

  // Determine which data source to use
  const hasStoreData = !!(storeVitals?.heartRate);
  const hasDbData = !!(dbVitals?.heartRate);
  const hasData = hasStoreData || hasDbData;

  const result = useMemo(() => {
    if (hasStoreData && storeVitals) {
      return generateResultFromScanData(
        { heartRate: storeVitals.heartRate, hrv: storeVitals.hrv, spo2: storeVitals.spo2 },
        storeSQI ?? 0.5,
        storeTimestamp ? new Date(storeTimestamp).toISOString() : undefined
      );
    }
    if (hasDbData && dbVitals) {
      return generateResultFromScanData(
        { heartRate: dbVitals.heartRate, hrv: dbVitals.hrv, spo2: dbVitals.spo2 },
        dbSQI ?? 0.5,
        dbTimestamp ? dbTimestamp.toISOString() : undefined
      );
    }
    return null;
  }, [hasStoreData, storeVitals, storeSQI, storeTimestamp, hasDbData, dbVitals, dbSQI, dbTimestamp]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    queryClient.invalidateQueries({ queryKey: ['acuvital-db-fallback'] });
    setTimeout(() => setRefreshing(false), 800);
  }, [queryClient]);

  return (
    <div className="px-4 sm:px-6 py-4 sm:py-6 max-w-5xl mx-auto space-y-4 sm:space-y-6 pb-24">
      {/* Header */}
      <div className="bg-united-navy-dark rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-united-gold/20 rounded-xl p-2.5">
            <HeartPulse className="h-5 w-5 sm:h-6 sm:w-6 text-united-gold" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white">AcuRhythm Signals</h1>
            <p className="text-[11px] sm:text-xs text-white/60">Cardiac Rhythm Intelligence</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:ml-auto">
          <Badge variant="outline" className="border-united-gold/40 text-united-gold-light text-[10px]">
            AI Estimate
          </Badge>
          <Button
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing || isLoading || !hasData}
            className="min-h-[44px] px-3 sm:px-4 bg-united-gold text-united-navy-dark font-semibold hover:bg-united-gold-light touch-manipulation"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="ml-1.5 text-xs">Refresh</span>
          </Button>
        </div>
      </div>

      {/* AI Disclaimer */}
      <div className="bg-united-navy-light/50 border border-united-navy-lighter/30 rounded-lg py-2.5 px-3 sm:px-4">
        <p className="text-[10px] sm:text-xs text-white/90 flex items-start sm:items-center gap-2 leading-relaxed">
          <Brain className="h-3.5 w-3.5 flex-shrink-0 text-united-gold-light mt-0.5 sm:mt-0" />
          <span>{ACURHYTHM_DISCLAIMER}</span>
        </p>
      </div>

      {/* Loading state */}
      {isLoading && !hasData && (
        <Card className="border-united-navy/20 dark:border-united-navy-lighter/30">
          <CardContent className="p-8 flex flex-col items-center justify-center text-center">
            <RefreshCw className="h-8 w-8 text-muted-foreground animate-spin mb-3" />
            <p className="text-sm text-muted-foreground">Loading scan data...</p>
          </CardContent>
        </Card>
      )}

      {/* Empty state — no scan data */}
      {!isLoading && !hasData && (
        <Card className="border-united-navy/20 dark:border-united-navy-lighter/30">
          <CardContent className="p-8 sm:p-12 flex flex-col items-center justify-center text-center">
            <AlertCircle className="h-10 w-10 text-muted-foreground mb-4" />
            <h2 className="text-base font-semibold text-foreground mb-2">No Scan Data Available</h2>
            <p className="text-sm text-muted-foreground max-w-md">
              Complete an AcuVital One scan to see your cardiac rhythm analysis. 
              Values are derived from your real scan vitals using clinical formulae.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Real data display */}
      {result && (
        <>
          {/* Status + Gauge Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <RhythmStatusCard
              rhythmState={result.rhythmState}
              signalQuality={result.signalQuality}
              variabilityScore={result.variabilityScore}
              timestamp={result.timestamp}
            />

            <Card className="border-united-navy/20 dark:border-united-navy-lighter/30 flex items-center justify-center">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center">
                <ConfidenceGauge
                  score={result.confidence}
                  label={result.confidenceLabel}
                />
                <p className="text-[10px] text-muted-foreground mt-3 text-center max-w-[180px]">
                  Weighted score from model output, signal quality & feature stability
                </p>
              </CardContent>
            </Card>
          </div>

          {/* AFib Risk Score */}
          <AfibRiskCard score={result.afibRiskScore} level={result.afibRiskLevel} />

          {/* IBI Variability Chart */}
          <VariabilityTrendChart data={result.ibiSeries} />

          {/* Mini Waveform */}
          <MiniWaveform data={result.waveformData} />
        </>
      )}
    </div>
  );
};

export default AcuRhythmPage;
