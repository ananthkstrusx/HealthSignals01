
import React, { memo,  useState, useEffect  } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface ServiceContribution {
  name: string;
  weight: number;
  score: number;
  contribution: number;
  trend: 'up' | 'down' | 'stable';
  available: boolean;
  lastUpdated?: string;
  dataPoints?: number;
}

const ServiceContributions = () => {
  const { user } = useAuth();
  const [contributions, setContributions] = useState<ServiceContribution[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRealContributions = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Get the latest wellbeing score to see current contributions
      const { data: latestScore } = await supabase
        .from('ai_wellbeing_scores')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Get weight configurations
      const { data: weightConfigs } = await supabase
        .from('ai_wellbeing_weight_configs')
        .select('*')
        .eq('user_id', user.id);

      // Fetch actual data counts for each service
      const [
        biomarkersCount,
        diseaseProgressionCount,
        labResultsCount,
        radiologyCount,
        cancerMarkersCount,
        encountersCount,
        clinicalNotesCount,
        imagingCount,
        ecgCount,
        cognitiveCount,
        dermatologyCount,
        symptomsCount
      ] = await Promise.all([
        supabase.from('ai_biomarker_readings').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('ai_disease_risk_assessments').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('laboratory_results').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('radiology_tests').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('cancer_markers').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('encounters').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('clinical_notes').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('ai_imaging_analyses').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('ai_ecg_analyses').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('ai_cognitive_assessments').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('ai_dermatology_analyses').select('id', { count: 'exact' }).eq('user_id', user.id),
        supabase.from('symptom_assessments').select('id', { count: 'exact' }).eq('user_id', user.id)
      ]);

      // Build contributions array with real data
      const realContributions: ServiceContribution[] = [
        {
          name: 'AI Biomarkers',
          weight: getWeight(weightConfigs, 'biomarkers', 20),
          score: getServiceScore(latestScore?.ai_module_scores, 'biomarkers'),
          contribution: getServiceContribution(latestScore?.ai_module_scores, 'biomarkers'),
          trend: calculateTrend(user.id, 'biomarkers'),
          available: (biomarkersCount.count || 0) > 0,
          dataPoints: biomarkersCount.count || 0
        },
        {
          name: 'AI Disease Progression',
          weight: getWeight(weightConfigs, 'disease-progression', 15),
          score: getServiceScore(latestScore?.ai_module_scores, 'disease-progression'),
          contribution: getServiceContribution(latestScore?.ai_module_scores, 'disease-progression'),
          trend: calculateTrend(user.id, 'disease-progression'),
          available: (diseaseProgressionCount.count || 0) > 0,
          dataPoints: diseaseProgressionCount.count || 0
        },
        {
          name: 'Diagnostic Data',
          weight: getWeight(weightConfigs, 'diagnostic-data', 20),
          score: getServiceScore(latestScore?.ai_module_scores, 'diagnostic-data'),
          contribution: getServiceContribution(latestScore?.ai_module_scores, 'diagnostic-data'),
          trend: calculateTrend(user.id, 'diagnostic-data'),
          available: ((labResultsCount.count || 0) + (radiologyCount.count || 0) + (cancerMarkersCount.count || 0)) > 0,
          dataPoints: (labResultsCount.count || 0) + (radiologyCount.count || 0) + (cancerMarkersCount.count || 0)
        },
        {
          name: 'Clinical Data',
          weight: getWeight(weightConfigs, 'clinical-data', 15),
          score: getServiceScore(latestScore?.ai_module_scores, 'clinical-data'),
          contribution: getServiceContribution(latestScore?.ai_module_scores, 'clinical-data'),
          trend: calculateTrend(user.id, 'clinical-data'),
          available: ((encountersCount.count || 0) + (clinicalNotesCount.count || 0)) > 0,
          dataPoints: (encountersCount.count || 0) + (clinicalNotesCount.count || 0)
        },
        {
          name: 'AI Imaging',
          weight: getWeight(weightConfigs, 'imaging', 10),
          score: getServiceScore(latestScore?.ai_module_scores, 'imaging'),
          contribution: getServiceContribution(latestScore?.ai_module_scores, 'imaging'),
          trend: calculateTrend(user.id, 'imaging'),
          available: (imagingCount.count || 0) > 0,
          dataPoints: imagingCount.count || 0
        },
        {
          name: 'AI ECG',
          weight: getWeight(weightConfigs, 'ecg', 8),
          score: getServiceScore(latestScore?.ai_module_scores, 'ecg'),
          contribution: getServiceContribution(latestScore?.ai_module_scores, 'ecg'),
          trend: calculateTrend(user.id, 'ecg'),
          available: (ecgCount.count || 0) > 0,
          dataPoints: ecgCount.count || 0
        },
        {
          name: 'AI Cognitive',
          weight: getWeight(weightConfigs, 'cognitive', 7),
          score: getServiceScore(latestScore?.ai_module_scores, 'cognitive'),
          contribution: getServiceContribution(latestScore?.ai_module_scores, 'cognitive'),
          trend: calculateTrend(user.id, 'cognitive'),
          available: (cognitiveCount.count || 0) > 0,
          dataPoints: cognitiveCount.count || 0
        },
        {
          name: 'AI Dermatology',
          weight: getWeight(weightConfigs, 'dermatology', 3),
          score: getServiceScore(latestScore?.ai_module_scores, 'dermatology'),
          contribution: getServiceContribution(latestScore?.ai_module_scores, 'dermatology'),
          trend: calculateTrend(user.id, 'dermatology'),
          available: (dermatologyCount.count || 0) > 0,
          dataPoints: dermatologyCount.count || 0
        },
        {
          name: 'AI Symptoms',
          weight: getWeight(weightConfigs, 'symptoms', 2),
          score: getServiceScore(latestScore?.ai_module_scores, 'symptoms'),
          contribution: getServiceContribution(latestScore?.ai_module_scores, 'symptoms'),
          trend: calculateTrend(user.id, 'symptoms'),
          available: (symptomsCount.count || 0) > 0,
          dataPoints: symptomsCount.count || 0
        }
      ];

      setContributions(realContributions);
    } catch (error) {
      console.error('Error fetching real contributions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getWeight = (weightConfigs: any[], serviceId: string, defaultWeight: number): number => {
    const config = weightConfigs?.find(w => w.service_id === serviceId);
    return config?.weight_value || defaultWeight;
  };

  const getServiceScore = (serviceScores: any, serviceId: string): number => {
    return serviceScores?.[serviceId]?.score || 0;
  };

  const getServiceContribution = (serviceScores: any, serviceId: string): number => {
    const score = getServiceScore(serviceScores, serviceId);
    const weight = serviceScores?.[serviceId]?.weight || 0;
    return (score * weight) / 100;
  };

  const calculateTrend = (userId: string, serviceId: string): 'up' | 'down' | 'stable' => {
    // This would need to compare recent scores vs previous scores
    // For now, return stable as placeholder - could be enhanced with historical data
    return 'stable';
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-red-500" />;
      default:
        return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  useEffect(() => {
    fetchRealContributions();
  }, [user?.id]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Service Contributions to Overall Score</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">Loading real data...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Real Data Service Contributions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {contributions.map((service, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{service.name}</span>
                  <Badge variant={service.available ? "default" : "secondary"} className="text-xs">
                    {service.weight}%
                  </Badge>
                  {service.dataPoints !== undefined && (
                    <span className="text-xs text-gray-500">
                      ({service.dataPoints} records)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {getTrendIcon(service.trend)}
                  <span className={`text-sm font-medium ${getTrendColor(service.trend)}`}>
                    {service.contribution.toFixed(1)}
                  </span>
                </div>
              </div>
              <Progress 
                value={service.available ? service.contribution : 0} 
                className="h-2"
              />
              <div className="flex justify-between text-xs text-gray-500">
                <span>Score: {service.available ? service.score : 'No Data'}</span>
                <span>
                  {service.available ? 'Active Data Source' : 'No Data Available'}
                </span>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <div className="text-sm">
            <div className="flex justify-between mb-2">
              <span>Active Data Sources:</span>
              <span className="font-medium">
                {contributions.filter(s => s.available).length}/{contributions.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Total Contribution:</span>
              <span className="font-medium">
                {contributions.filter(s => s.available).reduce((sum, s) => sum + s.contribution, 0).toFixed(1)} points
              </span>
            </div>
            <div className="flex justify-between mt-1">
              <span>Total Records:</span>
              <span className="font-medium">
                {contributions.reduce((sum, s) => sum + (s.dataPoints || 0), 0)} health records
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ServiceContributions;
