import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle,
  CheckCircle,
  Activity,
  Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useAuth } from '@/contexts/AuthContext';
import { CVHealthScoreGauge } from './CVHealthScoreGauge';
import { KeyFindingsCard } from './KeyFindingsCard';
import { TrendChart } from './TrendChart';
import { RiskLevelIndicator } from './RiskLevelIndicator';

interface CVHealthData {
  healthScore: number;
  riskLevel: 'Low' | 'Moderate' | 'High';
  trend: 'improving' | 'stable' | 'deteriorating';
  keyFindings: {
    type: 'arrhythmia' | 'ischemia' | 'biomarker' | 'vitals';
    finding: string;
    severity: 'low' | 'moderate' | 'high';
    confidence: number;
  }[];
  lastUpdated: string;
}

export const CVHealthDashboard: React.FC = () => {
  const { user } = useAuth();
  const [healthData, setHealthData] = useState<CVHealthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate data loading
    const loadHealthData = async () => {
      setIsLoading(true);
      
      // Mock data - replace with actual API calls
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setHealthData({
        healthScore: 78,
        riskLevel: 'Moderate',
        trend: 'stable',
        keyFindings: [
          {
            type: 'arrhythmia',
            finding: 'Occasional PACs detected',
            severity: 'low',
            confidence: 85
          },
          {
            type: 'biomarker',
            finding: 'HbA1c slightly elevated (7.2%)',
            severity: 'moderate',
            confidence: 92
          },
          {
            type: 'vitals',
            finding: 'BP variability above normal',
            severity: 'moderate',
            confidence: 78
          }
        ],
        lastUpdated: new Date().toISOString()
      });
      
      setIsLoading(false);
    };

    if (user?.id) {
      loadHealthData();
    }
  }, [user?.id]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse flex space-x-4">
          <div className="rounded-full bg-muted h-12 w-12"></div>
          <div className="space-y-2">
            <div className="h-4 bg-muted rounded w-48"></div>
            <div className="h-4 bg-muted rounded w-36"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!healthData) {
    return (
      <div className="text-center p-8">
        <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">No cardiovascular data available</h3>
        <p className="text-muted-foreground">
          Complete your first ECG scan and biomarker reading to see your cardiovascular health insights.
        </p>
      </div>
    );
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'deteriorating':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Activity className="h-4 w-4 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with CV Health Score */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <CVHealthScoreGauge 
          score={healthData.healthScore}
          riskLevel={healthData.riskLevel}
          trend={healthData.trend}
        />
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-united-navy dark:text-united-gold" />
              AI Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <RiskLevelIndicator level={healthData.riskLevel} />
              <div className="flex items-center gap-2">
                {getTrendIcon(healthData.trend)}
                <span className="text-sm font-medium capitalize">
                  {healthData.trend}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Patient shows moderate cardiovascular risk with HbA1c 7.2%, occasional PACs, 
                and BP variability above normal range. Recommend lifestyle modification and 
                follow-up monitoring.
              </p>
              <div className="text-xs text-muted-foreground">
                Last updated: {new Date(healthData.lastUpdated).toLocaleString()}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Key Findings */}
      <KeyFindingsCard findings={healthData.keyFindings} />

      {/* Trend Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-united-navy dark:text-united-gold" />
            Cardiovascular Health Trends
          </CardTitle>
        </CardHeader>
        <CardContent>
          <TrendChart />
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="flex items-center justify-center p-6">
            <div className="text-center">
              <Activity className="h-8 w-8 text-united-navy dark:text-united-gold mx-auto mb-2" />
              <h3 className="font-semibold">New ECG Scan</h3>
              <p className="text-sm text-muted-foreground">Record new ECG</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="flex items-center justify-center p-6">
            <div className="text-center">
              <Heart className="h-8 w-8 text-united-navy dark:text-united-gold mx-auto mb-2" />
              <h3 className="font-semibold">Biomarker Test</h3>
              <p className="text-sm text-muted-foreground">Run AI biomarker analysis</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <CardContent className="flex items-center justify-center p-6">
            <div className="text-center">
              <TrendingUp className="h-8 w-8 text-united-navy dark:text-united-gold mx-auto mb-2" />
              <h3 className="font-semibold">Vitals Check</h3>
              <p className="text-sm text-muted-foreground">Record vital signs</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};