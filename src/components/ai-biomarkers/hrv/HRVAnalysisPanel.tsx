import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, Activity, TrendingUp, Brain, Target, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ForecuraHRVService as HRVService, type HRVAnalysisResult } from '@/services/hrv/forecuraHRVService';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import HRVMetricsDisplay from './HRVMetricsDisplay';
import HRVTrendAnalysis from './HRVTrendAnalysis';
import HRVLiveAnalysis from './HRVLiveAnalysis';
import HRVInsights from './HRVInsights';

const HRVAnalysisPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [hrvAnalyses, setHrvAnalyses] = useState<any[]>([]);
  const [latestAnalysis, setLatestAnalysis] = useState<HRVAnalysisResult | null>(null);

  // Fetch HRV data on component mount
  useEffect(() => {
    if (user?.id) {
      fetchHRVData();
    }
  }, [user?.id]);

  // Refresh when new HRV analysis is saved or when a scan completes
  useEffect(() => {
    const onUpdated = () => fetchHRVData();
    const onScan = () => fetchHRVData();

    window.addEventListener('hrv-analysis-updated', onUpdated as EventListener);
    window.addEventListener('biomarkerScanComplete', onScan as EventListener);
    window.addEventListener('save-scan-results', onScan as EventListener);

    return () => {
      window.removeEventListener('hrv-analysis-updated', onUpdated as EventListener);
      window.removeEventListener('biomarkerScanComplete', onScan as EventListener);
      window.removeEventListener('save-scan-results', onScan as EventListener);
    };
  }, [user?.id]);
  const fetchHRVData = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    try {
      const [analyses, latest] = await Promise.all([
        HRVService.getHRVAnalyses(user.id, 10),
        HRVService.getLatestHRVAnalysis(user.id)
      ]);
      
      // If no HRV analyses exist, try to convert biomarker data automatically
      if ((!analyses || analyses.length === 0) && (!latest)) {
        console.log('No HRV data found, attempting to convert biomarker data...');
        // Fetch biomarker readings and convert
        const { data: readings } = await supabase
          .from('ai_biomarker_readings')
          .select('*')
          .eq('user_id', user.id)
          .limit(10);
        const converted = HRVService.convertBiomarkerReadingsToHRV(readings || []);
        if (converted && converted.length > 0) {
          console.log('Successfully converted', converted.length, 'biomarker readings to HRV');
          setHrvAnalyses(converted);
          setLatestAnalysis(converted[0]);
          return;
        }
      }
      
      setHrvAnalyses(analyses);
      setLatestAnalysis(latest);
    } catch (error) {
      console.error('Error fetching HRV data:', error);
      toast({
        title: "Error",
        description: "Failed to load HRV data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateRealHRVFromBiomarkers = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    try {
      // Fetch biomarker readings and convert
      const { data: readings } = await supabase
        .from('ai_biomarker_readings')
        .select('*')
        .eq('user_id', user.id)
        .limit(10);
      const hrvFromBiomarkers = HRVService.convertBiomarkerReadingsToHRV(readings || []);
      
      if (hrvFromBiomarkers && hrvFromBiomarkers.length > 0) {
        toast({
          title: "HRV Analysis Updated",
          description: `Converted ${hrvFromBiomarkers.length} biomarker readings to HRV analysis`,
        });
        
        // Refresh data
        await fetchHRVData();
      } else {
        toast({
          title: "No HRV Data Available",
          description: "No biomarker readings with HRV data found. Perform biomarker scans first.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error converting biomarker data to HRV:', error);
      toast({
        title: "Error", 
        description: "Failed to convert biomarker data to HRV analysis",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading && hrvAnalyses.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-3">
            <Heart className="h-6 w-6 text-primary" />
            Heart Rate Variability Analysis
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Advanced HRV analysis with real-time monitoring, trend analysis, and AI-powered insights
          </p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">
              <Activity className="h-3 w-3 mr-1" />
              {hrvAnalyses.length} Analyses
            </Badge>
            {latestAnalysis?.classification?.overallStatus && (
              <Badge variant="outline">
                Latest: {latestAnalysis.classification.overallStatus}
              </Badge>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Generate Sample Data Button */}
      {hrvAnalyses.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center">
            <div className="mb-4">
              <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="text-lg font-semibold mb-2">No HRV Analysis Available</h3>
              <p className="text-muted-foreground">
                HRV analysis is calculated from biomarker scan data. Perform biomarker scans on the "Live Scan" tab to see HRV metrics.
              </p>
            </div>
            <Button 
              onClick={generateRealHRVFromBiomarkers} 
              disabled={isLoading}
              className="min-w-[200px]"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Converting...
                </>
              ) : (
                <>
                  <Heart className="h-4 w-4 mr-2" />
                  Convert Biomarker Data to HRV
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* HRV Analysis Tabs */}
      {hrvAnalyses.length > 0 && (
        <Tabs defaultValue="metrics" className="w-full">
          <TabsList className="grid grid-cols-2 gap-2 h-auto p-2">
            <TabsTrigger value="metrics" className="flex items-center justify-center gap-2 px-3 py-3 text-sm min-h-[48px]">
              <Heart className="h-4 w-4 flex-shrink-0" />
              <span className="text-center">HRV Metrics</span>
            </TabsTrigger>
            <TabsTrigger value="trends" className="flex items-center justify-center gap-2 px-3 py-3 text-sm min-h-[48px]">
              <TrendingUp className="h-4 w-4 flex-shrink-0" />
              <span className="text-center">Trend Analysis</span>
            </TabsTrigger>
            <TabsTrigger value="live" className="flex items-center justify-center gap-2 px-3 py-3 text-sm min-h-[48px]">
              <Activity className="h-4 w-4 flex-shrink-0" />
              <span className="text-center">Live Monitoring</span>
            </TabsTrigger>
            <TabsTrigger value="insights" className="flex items-center justify-center gap-2 px-3 py-3 text-sm min-h-[48px]">
              <Brain className="h-4 w-4 flex-shrink-0" />
              <span className="text-center">AI Insights</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="metrics" className="space-y-4 mt-6">
            <HRVMetricsDisplay 
              analyses={hrvAnalyses}
              latestAnalysis={latestAnalysis}
              onRefresh={fetchHRVData}
            />
          </TabsContent>

          <TabsContent value="trends" className="space-y-4 mt-6">
            <HRVTrendAnalysis 
              userId={user?.id || ''}
              analyses={hrvAnalyses}
            />
          </TabsContent>

          <TabsContent value="live" className="space-y-4 mt-6">
            <HRVLiveAnalysis 
              onNewAnalysis={fetchHRVData}
            />
          </TabsContent>

          <TabsContent value="insights" className="space-y-4 mt-6">
            <HRVInsights 
              analyses={hrvAnalyses}
              latestAnalysis={latestAnalysis}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default HRVAnalysisPanel;