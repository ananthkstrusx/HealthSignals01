import { useEffect, useState } from 'react';
import { Activity, Camera, Clock, Heart, Sparkles, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useSeniorCarePanels } from '../context/useSeniorCarePanels';
import { AIDisclaimer } from './AIDisclaimer';
import { formatDistanceToNow } from 'date-fns';

interface HealthSummary {
  lastScanDate: string | null;
  overallScore: number;
  heartRate: number | null;
  bloodPressure: string | null;
  spo2: number | null;
}

export function WelcomeBanner() {
  const { user } = useAuth();
  const { setActivePanel } = useSeniorCarePanels();
  const [summary, setSummary] = useState<HealthSummary>({
    lastScanDate: null,
    overallScore: 0,
    heartRate: null,
    bloodPressure: null,
    spo2: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchLastScan() {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('ai_biomarker_readings')
          .select('scan_date, vitals, risk_scores, confidence_score')
          .eq('user_id', user.id)
          .order('scan_date', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          const vitals = data.vitals as Record<string, any> || {};
          const riskScores = data.risk_scores as Record<string, any> || {};
          
          setSummary({
            lastScanDate: data.scan_date,
            overallScore: riskScores.overall_health_score || Math.round((data.confidence_score || 0.75) * 100),
            heartRate: vitals.heart_rate || vitals.heartRate || null,
            bloodPressure: vitals.blood_pressure 
              ? `${vitals.blood_pressure.systolic}/${vitals.blood_pressure.diastolic}`
              : null,
            spo2: vitals.spo2 || vitals.oxygen_saturation || null,
          });
        }
      } catch (err) {
        console.error('Error fetching last scan:', err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchLastScan();
  }, [user?.id]);

  const userName = user?.user_metadata?.full_name?.split(' ')[0] || 'there';
  const hasRecentScan = summary.lastScanDate !== null;
  const timeSinceLastScan = summary.lastScanDate 
    ? formatDistanceToNow(new Date(summary.lastScanDate), { addSuffix: true })
    : null;

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 60) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  return (
    <Card className="overflow-hidden border-0 shadow-lg">
      <div className="absolute inset-0 bg-gradient-to-br from-teal-500/10 via-cyan-500/5 to-transparent pointer-events-none" />
      
      <CardContent className="relative p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Welcome Message */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-teal-500" />
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                Welcome back, {userName}!
              </h2>
            </div>
            
            {hasRecentScan ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>Last scan {timeSinceLastScan}</span>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Start your first AcuVital One scan to see your health insights
              </p>
            )}
          </div>

          {/* Quick Stats */}
          {hasRecentScan && !isLoading && (
            <div className="flex flex-wrap items-center gap-3">
              {summary.overallScore > 0 && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-background/80 border">
                  <TrendingUp className="h-4 w-4 text-teal-500" />
                  <span className="text-xs text-muted-foreground">Health Score</span>
                  <span className={`font-bold ${getScoreColor(summary.overallScore)}`}>
                    {summary.overallScore}%
                  </span>
                  <Badge variant="outline" className="text-[10px] px-1.5">AI*</Badge>
                </div>
              )}
              
              {summary.heartRate && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-background/80 border">
                  <Heart className="h-4 w-4 text-rose-500" />
                  <span className="text-xs text-muted-foreground">HR</span>
                  <span className="font-semibold">{summary.heartRate}</span>
                  <span className="text-xs text-muted-foreground">bpm</span>
                </div>
              )}
              
              {summary.spo2 && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-background/80 border">
                  <Activity className="h-4 w-4 text-blue-500" />
                  <span className="text-xs text-muted-foreground">SpO₂</span>
                  <span className="font-semibold">{summary.spo2}%</span>
                </div>
              )}
            </div>
          )}

          {/* Quick Scan Button */}
          <Button
            onClick={() => setActivePanel('scan')}
            className="shrink-0 gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 text-white shadow-lg"
            size="lg"
          >
            <Camera className="h-5 w-5" />
            <span>{hasRecentScan ? 'New Scan' : 'Start Scan'}</span>
          </Button>
        </div>

        {/* AI Disclaimer */}
        {hasRecentScan && (
          <div className="mt-4 pt-4 border-t border-border/50">
            <AIDisclaimer variant="compact" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
