
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, TrendingUp, Activity, Heart, Stethoscope, Users } from 'lucide-react';

interface DashboardViewProps {
  timeframe: string;
  setTimeframe: (value: string) => void;
  cvdData: any;
  liverData: any;
  prediabetesData: any;
  copdData: any;
  ckdData: any;
  isLoading: boolean;
}

export function DashboardView({
  timeframe,
  setTimeframe,
  cvdData,
  liverData,
  prediabetesData,
  copdData,
  ckdData,
  isLoading
}: DashboardViewProps) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            Loading dashboard data...
          </div>
        </CardContent>
      </Card>
    );
  }

  const diseaseModules = [
    {
      id: 'cvd',
      name: 'CVD Risk',
      icon: Heart,
      data: cvdData,
      color: 'text-red-500',
      bgColor: 'bg-red-50'
    },
    {
      id: 'liver',
      name: 'Liver Risk',
      icon: Activity,
      data: liverData,
      color: 'text-orange-500',
      bgColor: 'bg-orange-50'
    },
    {
      id: 'prediabetes',
      name: 'Prediabetes Risk',
      icon: TrendingUp,
      data: prediabetesData,
      color: 'text-blue-500',
      bgColor: 'bg-blue-50'
    },
    {
      id: 'copd',
      name: 'COPD Risk',
      icon: Stethoscope,
      data: copdData,
      color: 'text-purple-500',
      bgColor: 'bg-purple-50'
    },
    {
      id: 'ckd',
      name: 'CKD Risk',
      icon: Users,
      data: ckdData,
      color: 'text-green-500',
      bgColor: 'bg-green-50'
    }
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Disease Progression Dashboard</CardTitle>
          <CardDescription>
            Overview of all enabled disease progression assessments
          </CardDescription>
          <div className="flex items-center gap-4 mt-4">
            <Select value={timeframe} onValueChange={setTimeframe}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select timeframe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="year">Last Year</SelectItem>
                <SelectItem value="month">Last Month</SelectItem>
                <SelectItem value="week">Last Week</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {diseaseModules.map((module) => {
              const Icon = module.icon;
              const hasData = module.data && module.data.length > 0;
              const latestAssessment = hasData ? module.data[0] : null;
              
              return (
                <Card key={module.id} className={`${module.bgColor} border-l-4 ${module.color.replace('text-', 'border-')}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon className={`h-5 w-5 ${module.color}`} />
                        <CardTitle className="text-lg">{module.name}</CardTitle>
                      </div>
                      <Badge variant={hasData ? "default" : "secondary"}>
                        {hasData ? "Active" : "No Data"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {hasData && latestAssessment ? (
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium">Latest Risk Score:</span>
                          <span className="text-lg font-bold">
                            {module.id === 'copd' 
                              ? latestAssessment.risk_score || 'N/A'
                              : latestAssessment.risk_score?.toFixed(1) || 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Risk Category:</span>
                          <span className="text-sm font-medium">
                            {module.id === 'copd' 
                              ? latestAssessment.risk_category || 'N/A'
                              : latestAssessment.risk_level || 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Confidence:</span>
                          <span className="text-sm">{latestAssessment.confidence_score || 'N/A'}%</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Last assessed: {new Date(latestAssessment.created_at || latestAssessment.assessment_date).toLocaleDateString()}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <div className="text-sm text-muted-foreground">
                          No assessments available
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Complete data inputs to generate risk assessments
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Summary Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Assessment Summary</CardTitle>
          <CardDescription>
            Overall statistics for the selected timeframe
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold">
                {diseaseModules.filter(m => m.data && m.data.length > 0).length}
              </div>
              <div className="text-sm text-muted-foreground">Active Assessments</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">
                {diseaseModules.reduce((total, m) => total + (m.data?.length || 0), 0)}
              </div>
              <div className="text-sm text-muted-foreground">Total Assessments</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">
                {Math.round(diseaseModules
                  .filter(m => m.data && m.data.length > 0)
                  .reduce((sum, m) => sum + (m.data[0]?.risk_score || 0), 0) / 
                  Math.max(1, diseaseModules.filter(m => m.data && m.data.length > 0).length)
                )}
              </div>
              <div className="text-sm text-muted-foreground">Avg Risk Score</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">
                {Math.round(diseaseModules
                  .filter(m => m.data && m.data.length > 0)
                  .reduce((sum, m) => sum + (m.data[0]?.confidence_score || 0), 0) / 
                  Math.max(1, diseaseModules.filter(m => m.data && m.data.length > 0).length)
                )}%
              </div>
              <div className="text-sm text-muted-foreground">Avg Confidence</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
