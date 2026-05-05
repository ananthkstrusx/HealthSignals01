import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Users, Globe, TrendingUp, Database } from 'lucide-react';
import { SyntheticBiomarkerTrainingService } from '@/services/syntheticBiomarkerTrainingService';

interface TrainingDataStatsProps {
  stats?: any;
  onRefresh?: () => Promise<void>;
}

const TrainingDataStats: React.FC<TrainingDataStatsProps> = ({ stats: externalStats, onRefresh }) => {
  const [internalStats, setInternalStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Use external stats if provided, otherwise load internal stats
  const stats = externalStats || internalStats;

  useEffect(() => {
    if (!externalStats) {
      loadStats();
    } else {
      setIsLoading(false);
    }
  }, [externalStats]);

  const loadStats = async () => {
    try {
      setIsLoading(true);
      const data = await SyntheticBiomarkerTrainingService.getTrainingDataStats();
      setInternalStats(data);
    } catch (error) {
      console.error('Failed to load training data stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Equal coverage targets for all ethnicities with boosted Indian representation
  const ethnicityTargets = {
    'Indian': 40000, // 8x weight for populous nation
    'Caucasian': 10000, // 2x baseline
    'African American': 10000, // 2x baseline
    'Hispanic': 10000, // 2x baseline
    'East Asian': 10000, // 2x baseline
    'Middle Eastern': 10000, // 2x baseline (updated as requested)
    'Southeast Asian': 10000, // 2x baseline
    'Mixed': 10000 // 2x baseline
  };

  const totalTarget = Object.values(ethnicityTargets).reduce((sum, target) => sum + target, 0);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 rounded"></div>
                <div className="h-3 bg-gray-200 rounded w-5/6"></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-blue-600" />
            ML Training Data Coverage
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {stats?.totalCount?.toLocaleString() || '0'}
              </div>
              <div className="text-sm text-muted-foreground">Total Records</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {totalTarget.toLocaleString()}
              </div>
              <div className="text-sm text-muted-foreground">Target Records</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {Object.keys(ethnicityTargets).length}
              </div>
              <div className="text-sm text-muted-foreground">Ethnicities</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {stats?.totalCount ? Math.round((stats.totalCount / totalTarget) * 100) : 0}%
              </div>
              <div className="text-sm text-muted-foreground">Coverage</div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Overall Progress</span>
              <span className="text-sm text-muted-foreground">
                {stats?.totalCount?.toLocaleString() || '0'} / {totalTarget.toLocaleString()}
              </span>
            </div>
            <Progress 
              value={stats?.totalCount ? (stats.totalCount / totalTarget) * 100 : 0} 
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-green-600" />
            Ethnicity Coverage Targets
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground mb-4">
            Equal baseline coverage with enhanced representation for populous nations like India
          </div>
          
          {Object.entries(ethnicityTargets).map(([ethnicity, target]) => {
            const current = stats?.demographics?.ethnicities?.[ethnicity] || 0;
            const percentage = (current / target) * 100;
            
            return (
              <div key={ethnicity} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{ethnicity}</span>
                    {ethnicity === 'Indian' && (
                      <Badge variant="secondary" className="text-xs">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        Boosted
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {current.toLocaleString()} / {target.toLocaleString()}
                  </div>
                </div>
                <Progress value={Math.min(100, percentage)} className="h-2" />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {stats?.demographics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-600" />
              Current Demographics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              {stats.demographics.genders && Object.entries(stats.demographics.genders).map(([gender, count]) => (
                <div key={gender}>
                  <div className="text-lg font-semibold text-purple-600">
                    {(count as number).toLocaleString()}
                  </div>
                  <div className="text-sm text-muted-foreground capitalize">{gender}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TrainingDataStats;
