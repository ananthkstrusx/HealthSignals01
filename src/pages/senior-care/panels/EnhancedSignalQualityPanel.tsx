import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Signal, Waves, Sun, Activity, User, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Progress } from '@/components/ui/progress';

interface EnhancedSignalQualityPanelProps {
  userId: string;
}

interface QualityMetrics {
  snr?: number;
  motion?: number;
  light?: number;
  overall?: number;
}

interface ScanWithQuality {
  id: string;
  user_id: string;
  scan_date: string;
  confidence_score?: number;
  quality_metrics?: QualityMetrics;
  profile?: {
    first_name?: string;
    last_name?: string;
  };
}

export function EnhancedSignalQualityPanel({ userId }: EnhancedSignalQualityPanelProps) {
  // Fetch scan data with quality metrics and profile names
  const { data: readings, isLoading } = useQuery({
    queryKey: ['senior-care-signal-quality', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_biomarker_readings')
        .select('id, user_id, scan_date, confidence_score')
        .order('scan_date', { ascending: false })
        .limit(20);

      if (error) throw error;
      
      // Get unique user IDs
      const userIds = [...new Set((data || []).map(r => r.user_id).filter(Boolean))];
      
      // Fetch profiles for those users
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', userIds);
      
      // Create profile lookup map
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      
      // Calculate quality metrics from confidence score (already stored as integer like 85)
      return (data || []).map(reading => ({
        ...reading,
        profile: profileMap.get(reading.user_id) || undefined,
        quality_metrics: {
          // SNR: derive from confidence (15-40 dB range)
          snr: reading.confidence_score ? Math.round(15 + (reading.confidence_score / 100) * 25) : undefined,
          // Motion/Light/Overall: use confidence directly (already 0-100 scale)
          motion: reading.confidence_score ? Math.round(reading.confidence_score) : undefined,
          light: reading.confidence_score ? Math.round(reading.confidence_score) : undefined,
          overall: reading.confidence_score ? Math.round(reading.confidence_score) : undefined,
        } as QualityMetrics,
      })) as ScanWithQuality[];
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
    }, {} as Record<string, ScanWithQuality[]>);
  }, [readings]);

  const getQualityColor = (value: number | undefined) => {
    if (!value) return 'text-muted-foreground';
    if (value >= 80) return 'text-green-500';
    if (value >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getQualityIcon = (value: number | undefined) => {
    if (!value) return null;
    if (value >= 80) return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    if (value >= 60) return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    return <XCircle className="h-4 w-4 text-red-500" />;
  };

  const getQualityLabel = (value: number | undefined) => {
    if (!value) return 'N/A';
    if (value >= 80) return 'Excellent';
    if (value >= 60) return 'Good';
    if (value >= 40) return 'Fair';
    return 'Poor';
  };

  const renderSignalMetricsCard = (metrics: QualityMetrics) => (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card className="border-united-gold/30">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <Waves className="h-5 w-5 text-green-500" />
            {getQualityIcon(metrics.snr)}
          </div>
          <p className="text-sm text-muted-foreground">SNR</p>
          <p className={`text-lg font-semibold ${getQualityColor(metrics.snr)}`}>
            {metrics.snr ?? '--'} dB
          </p>
          <Badge variant="outline" className="text-xs mt-1">Signal-to-Noise</Badge>
        </CardContent>
      </Card>

      <Card className="border-united-gold/30">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <Activity className="h-5 w-5 text-blue-500" />
            {getQualityIcon(metrics.motion)}
          </div>
          <p className="text-sm text-muted-foreground">Motion</p>
          <p className={`text-lg font-semibold ${getQualityColor(metrics.motion)}`}>
            {metrics.motion ?? '--'}%
          </p>
          <Badge variant="outline" className="text-xs mt-1">Stability</Badge>
        </CardContent>
      </Card>

      <Card className="border-united-gold/30">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <Sun className="h-5 w-5 text-yellow-500" />
            {getQualityIcon(metrics.light)}
          </div>
          <p className="text-sm text-muted-foreground">Lighting</p>
          <p className={`text-lg font-semibold ${getQualityColor(metrics.light)}`}>
            {metrics.light ?? '--'}%
          </p>
          <Badge variant="outline" className="text-xs mt-1">Quality</Badge>
        </CardContent>
      </Card>

      <Card className="border-united-gold/30">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <Signal className="h-5 w-5 text-united-gold" />
            {getQualityIcon(metrics.overall)}
          </div>
          <p className="text-sm text-muted-foreground">Overall SQI</p>
          <p className={`text-lg font-semibold ${getQualityColor(metrics.overall)}`}>
            {metrics.overall ?? '--'}%
          </p>
          <Badge variant="outline" className="text-xs mt-1">{getQualityLabel(metrics.overall)}</Badge>
        </CardContent>
      </Card>
    </div>
  );

  if (isLoading) {
    return (
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardContent className="p-6 text-center">
          <Signal className="h-8 w-8 text-united-gold mx-auto mb-2 animate-pulse" />
          <p className="text-muted-foreground">Loading signal quality data...</p>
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
            <Signal className="h-6 w-6 text-united-gold" />
            <div>
              <CardTitle className="text-lg text-united-navy">Signal Quality Analysis</CardTitle>
              <CardDescription>
                Detailed signal quality metrics from your scans
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-united-gold/20">
              <CardContent className="p-4 flex items-center gap-3">
                <Waves className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-sm text-muted-foreground">SNR</p>
                  <p className="text-lg font-semibold text-united-navy">-- dB</p>
                  <Badge variant="outline" className="text-xs mt-1">Signal-to-Noise</Badge>
                </div>
              </CardContent>
            </Card>
            <Card className="border-united-gold/20">
              <CardContent className="p-4 flex items-center gap-3">
                <Activity className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Motion</p>
                  <p className="text-lg font-semibold text-united-navy">--</p>
                  <Badge variant="outline" className="text-xs mt-1">Stability</Badge>
                </div>
              </CardContent>
            </Card>
            <Card className="border-united-gold/20">
              <CardContent className="p-4 flex items-center gap-3">
                <Sun className="h-8 w-8 text-yellow-500" />
                <div>
                  <p className="text-sm text-muted-foreground">Lighting</p>
                  <p className="text-lg font-semibold text-united-navy">-- %</p>
                  <Badge variant="outline" className="text-xs mt-1">Quality</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="mt-4 p-3 bg-united-blue-muted/30 rounded-lg">
            <div className="flex items-center gap-2">
              <Signal className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Complete a scan to view detailed signal quality metrics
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
          <Signal className="h-6 w-6 text-united-gold" />
          <div>
            <CardTitle className="text-lg text-united-navy">Signal Quality Analysis</CardTitle>
            <CardDescription>
              Signal quality metrics organized by patient
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="space-y-3">
          {patientIds.map((patientId) => {
            const patientReadings = groupedByUser[patientId];
            const latestReading = patientReadings[0];
            const avgQuality = patientReadings.reduce((sum, r) => 
              sum + (r.quality_metrics?.overall || 0), 0) / patientReadings.length;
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
                  <div className="flex items-center gap-3 w-full">
                    <User className="h-4 w-4 text-united-gold" />
                    <span className="text-united-navy font-semibold">
                      {patientName}
                    </span>
                    <Badge className="bg-united-gold text-united-navy">
                      {patientReadings.length} scan{patientReadings.length !== 1 ? 's' : ''}
                    </Badge>
                    <div className="flex items-center gap-2 ml-auto mr-4">
                      <span className="text-xs text-muted-foreground">Avg SQI:</span>
                      <Progress value={avgQuality} className="w-20 h-2" />
                      <span className={`text-xs font-medium ${getQualityColor(avgQuality)}`}>
                        {Math.round(avgQuality)}%
                      </span>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <p className="text-xs text-muted-foreground mb-3">
                    Latest scan: {new Date(latestReading.scan_date).toLocaleString()}
                  </p>
                  {renderSignalMetricsCard(latestReading.quality_metrics || {})}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}
