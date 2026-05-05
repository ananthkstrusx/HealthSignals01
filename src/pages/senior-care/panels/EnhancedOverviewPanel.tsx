import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Heart, Brain, Droplets, TrendingUp, User } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

interface EnhancedOverviewPanelProps {
  userId: string;
}

interface BiomarkerReading {
  id: string;
  user_id: string;
  scan_date: string;
  vitals: {
    heartRate?: number;
    spo2?: number;
    systolicBP?: number;
    diastolicBP?: number;
    respiratoryRate?: number;
    temperature?: number;
  };
  biomarkers: {
    glucose?: number;
    hba1c?: number;
    cholesterol?: number;
    hemoglobin?: number;
    bilirubin?: number;
  };
  risk_scores: {
    cardiovascular?: number;
    metabolic?: number;
    cognitive?: number;
  };
  confidence_score?: number;
  profile?: {
    first_name?: string;
    last_name?: string;
  };
}

export function EnhancedOverviewPanel({ userId }: EnhancedOverviewPanelProps) {
  // Fetch patient scan data with profile names
  const { data: readings, isLoading } = useQuery({
    queryKey: ['senior-care-overview', userId],
    queryFn: async () => {
      // Fetch from acuvital_scans (migrated from ai_biomarker_readings)
      const { data: scans, error: scansError } = await supabase
        .from('acuvital_scans')
        .select('id, user_id, scan_timestamp, signal_quality_score')
        .order('scan_timestamp', { ascending: false })
        .limit(20);

      if (scansError) throw scansError;
      if (!scans?.length) return [];

      // Get unique user IDs
      const userIds = [...new Set(scans.map(s => s.user_id).filter(Boolean))];
      const scanIds = scans.map(s => s.id);
      
      // Fetch profiles and outputs in parallel
      const [profilesResult, outputsResult] = await Promise.all([
        supabase.from('profiles').select('id, first_name, last_name').in('id', userIds),
        supabase.from('acuvital_outputs')
          .select('scan_id, metric_type, value, confidence_score, domain')
          .in('scan_id', scanIds)
          .eq('is_suppressed', false)
      ]);

      const profileMap = new Map((profilesResult.data || []).map(p => [p.id, p]));
      
      // Group outputs by scan_id
      const outputsByScan = (outputsResult.data || []).reduce((acc, o) => {
        if (!acc[o.scan_id]) acc[o.scan_id] = [];
        acc[o.scan_id].push(o);
        return acc;
      }, {} as Record<string, typeof outputsResult.data>);

      // Transform to BiomarkerReading format
      return scans.map(scan => {
        const scanOutputs = outputsByScan[scan.id] || [];
        const getMetric = (type: string) => {
          const output = scanOutputs.find(o => o.metric_type === type);
          return output?.value ?? undefined;
        };

        return {
          id: scan.id,
          user_id: scan.user_id,
          scan_date: scan.scan_timestamp,
          vitals: {
            heart_rate: getMetric('heart_rate'),
            respiration_rate: getMetric('respiratory_rate'),
            oxygen_saturation: getMetric('spo2'),
            systolic_bp: getMetric('systolic_bp'),
            diastolic_bp: getMetric('diastolic_bp'),
          },
          biomarkers: {
            hemoglobin: getMetric('hemoglobin'),
            glucose: getMetric('glucose'),
          },
          risk_scores: {
            cardiovascular: getMetric('cardiovascular_risk'),
          },
          confidence_score: scan.signal_quality_score ? scan.signal_quality_score * 100 : undefined,
          profile: profileMap.get(scan.user_id) || undefined
        } as BiomarkerReading;
      });
    },
  });

  // Group readings by user
  const groupedByUser = React.useMemo(() => {
    if (!readings) return {};
    return readings.reduce((acc, reading) => {
      const key = reading.user_id || 'unknown';
      if (!acc[key]) acc[key] = [];
      acc[key].push(reading);
      return acc;
    }, {} as Record<string, BiomarkerReading[]>);
  }, [readings]);

  const renderVitalsCard = (vitals: BiomarkerReading['vitals']) => (
    <Card className="border-united-gold/30">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Heart className="h-5 w-5 text-red-500" />
          <span className="font-semibold text-united-navy">Vitals</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          <div>
            <p className="text-muted-foreground">Heart Rate</p>
            <p className="font-medium">{vitals?.heartRate ?? '--'} bpm</p>
          </div>
          <div>
            <p className="text-muted-foreground">SpO2</p>
            <p className="font-medium">{vitals?.spo2 ?? '--'}%</p>
          </div>
          <div>
            <p className="text-muted-foreground">Blood Pressure</p>
            <p className="font-medium">
              {vitals?.systolicBP ?? '--'}/{vitals?.diastolicBP ?? '--'} mmHg
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Resp Rate</p>
            <p className="font-medium">{vitals?.respiratoryRate ?? '--'} /min</p>
          </div>
          <div>
            <p className="text-muted-foreground">Temperature</p>
            <p className="font-medium">{vitals?.temperature ?? '--'}°C</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderMetabolicCard = (biomarkers: BiomarkerReading['biomarkers']) => (
    <Card className="border-united-gold/30">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Droplets className="h-5 w-5 text-amber-500" />
          <span className="font-semibold text-united-navy">Metabolic</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          <div>
            <p className="text-muted-foreground">Glucose</p>
            <p className="font-medium">{biomarkers?.glucose ?? '--'} mg/dL</p>
          </div>
          <div>
            <p className="text-muted-foreground">HbA1c</p>
            <p className="font-medium">{biomarkers?.hba1c ?? '--'}%</p>
          </div>
          <div>
            <p className="text-muted-foreground">Cholesterol</p>
            <p className="font-medium">{biomarkers?.cholesterol ?? '--'} mg/dL</p>
          </div>
          <div>
            <p className="text-muted-foreground">Hemoglobin</p>
            <p className="font-medium">{biomarkers?.hemoglobin ?? '--'} g/dL</p>
          </div>
          <div>
            <p className="text-muted-foreground">Bilirubin</p>
            <p className="font-medium">{biomarkers?.bilirubin ?? '--'} mg/dL</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderCognitiveCard = (riskScores: BiomarkerReading['risk_scores']) => (
    <Card className="border-united-gold/30">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Brain className="h-5 w-5 text-purple-500" />
          <span className="font-semibold text-united-navy">Cognitive & Risk</span>
        </div>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div>
            <p className="text-muted-foreground">Cardiovascular</p>
            <p className="font-medium">{riskScores?.cardiovascular ?? '--'}%</p>
          </div>
          <div>
            <p className="text-muted-foreground">Metabolic</p>
            <p className="font-medium">{riskScores?.metabolic ?? '--'}%</p>
          </div>
          <div>
            <p className="text-muted-foreground">Cognitive</p>
            <p className="font-medium">{riskScores?.cognitive ?? '--'}%</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardContent className="p-6 text-center">
          <Activity className="h-8 w-8 text-united-gold mx-auto mb-2 animate-pulse" />
          <p className="text-muted-foreground">Loading patient data...</p>
        </CardContent>
      </Card>
    );
  }

  const patientIds = Object.keys(groupedByUser);

  if (patientIds.length === 0) {
    return (
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-united-gold" />
            <div>
              <CardTitle className="text-lg text-united-navy">Health Overview</CardTitle>
              <CardDescription>
                Complete a SpectraSense Scan to view comprehensive health metrics
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-united-gold/20">
              <CardContent className="p-4 flex items-center gap-3">
                <Heart className="h-8 w-8 text-red-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Vitals</p>
                  <p className="text-lg font-semibold text-united-navy">--</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-united-gold/20">
              <CardContent className="p-4 flex items-center gap-3">
                <Droplets className="h-8 w-8 text-amber-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Metabolic</p>
                  <p className="text-lg font-semibold text-united-navy">--</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-united-gold/20">
              <CardContent className="p-4 flex items-center gap-3">
                <Brain className="h-8 w-8 text-purple-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Cognitive</p>
                  <p className="text-lg font-semibold text-united-navy">--</p>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="mt-4 p-3 bg-united-blue-muted/30 rounded-lg">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Start a scan above to generate personalized health insights
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-united-gold/30 bg-united-blue-muted/20">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <Activity className="h-6 w-6 text-united-gold" />
          <div>
            <CardTitle className="text-lg text-united-navy">Health Overview</CardTitle>
            <CardDescription>
              Patient scan data organized by Vitals, Metabolic, and Cognitive
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="space-y-3">
          {patientIds.map((patientId) => {
            const patientReadings = groupedByUser[patientId];
            const latestReading = patientReadings[0];
            const patientName = latestReading.profile?.first_name && latestReading.profile?.last_name
              ? `${latestReading.profile.first_name} ${latestReading.profile.last_name}`
              : `Patient ${patientId.slice(0, 8)}...`;
            
            return (
              <AccordionItem
                key={patientId}
                value={patientId}
                className="border border-united-gold/30 rounded-lg bg-white"
              >
                <AccordionTrigger className="px-4 py-3 hover:bg-united-blue-muted/30">
                  <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-united-gold" />
                    <span className="text-united-navy font-semibold">
                      {patientName}
                    </span>
                    <Badge className="bg-united-gold text-united-navy">
                      {patientReadings.length} scan{patientReadings.length !== 1 ? 's' : ''}
                    </Badge>
                    {latestReading.confidence_score && (
                      <Badge variant="outline" className="text-xs">
                        {Math.round(latestReading.confidence_score)}% confidence
                      </Badge>
                    )}
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <p className="text-xs text-muted-foreground mb-3">
                    Latest scan: {new Date(latestReading.scan_date).toLocaleString()}
                  </p>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {renderVitalsCard(latestReading.vitals)}
                    {renderMetabolicCard(latestReading.biomarkers)}
                    {renderCognitiveCard(latestReading.risk_scores)}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}
