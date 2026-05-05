import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, TrendingUp, BarChart3, Globe } from 'lucide-react';
import { getDemographicAnalytics } from '@/services/ecgBiomarkerService';
import { Progress } from '@/components/ui/progress';

export function DemographicAnalyticsPanel() {
  const [analytics, setAnalytics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const data = await getDemographicAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAnalyticsByDimension = (dimension: 'age_group' | 'gender' | 'ethnicity' | 'region') => {
    const grouped = analytics.reduce((acc, item) => {
      const key = item[dimension];
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {} as Record<string, any[]>);

    return Object.entries(grouped).map(([key, items]: [string, any[]]) => ({
      label: key,
      count: items.reduce((sum: number, item: any) => sum + (item.total_predictions || 0), 0),
      avgHb: items.reduce((sum: number, item: any) => sum + (item.avg_hemoglobin || 0), 0) / items.length,
      avgHbA1c: items.reduce((sum: number, item: any) => sum + (item.avg_hba1c || 0), 0) / items.length,
      avgChol: items.reduce((sum: number, item: any) => sum + (item.avg_cholesterol || 0), 0) / items.length,
      accuracy: items.reduce((sum: number, item: any) => sum + (item.demographic_accuracy || 0), 0) / items.length,
      biasScore: items.reduce((sum: number, item: any) => sum + (item.demographic_bias_score || 0), 0) / items.length
    }));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Demographic Stratification Analytics
          </CardTitle>
          <CardDescription>
            Performance metrics across age groups, genders, ethnicities, regions, and chronic conditions
          </CardDescription>
          <div className="flex gap-2 mt-2">
            <Badge variant="destructive">Restricted Access</Badge>
            <Badge variant="outline">Admin Only</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="age" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="age">Age Groups</TabsTrigger>
              <TabsTrigger value="gender">Gender</TabsTrigger>
              <TabsTrigger value="ethnicity">Ethnicity</TabsTrigger>
              <TabsTrigger value="region">Region</TabsTrigger>
              <TabsTrigger value="chronic">Chronic</TabsTrigger>
            </TabsList>

            {loading ? (
              <div className="py-8 text-center text-muted-foreground">
                Loading demographic analytics...
              </div>
            ) : (
              <>
                <TabsContent value="age" className="space-y-4 mt-4">
                  {getAnalyticsByDimension('age_group').map((item) => (
                    <Card key={item.label} className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-medium">{item.label}</h3>
                        <Badge variant="outline">{item.count} predictions</Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Avg Hemoglobin</p>
                          <p className="text-sm font-medium">{item.avgHb.toFixed(1)} g/dL</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Avg HbA1c</p>
                          <p className="text-sm font-medium">{item.avgHbA1c.toFixed(1)}%</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Avg Cholesterol</p>
                          <p className="text-sm font-medium">{item.avgChol.toFixed(0)} mg/dL</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Model Accuracy</p>
                          <Progress value={item.accuracy * 100} className="h-2 mt-1" />
                          <p className="text-xs text-muted-foreground mt-1">
                            {(item.accuracy * 100).toFixed(1)}%
                          </p>
                        </div>
                      </div>

                      {item.biasScore > 0.1 && (
                        <div className="mt-3 p-2 bg-yellow-50 rounded border border-yellow-200">
                          <p className="text-xs text-yellow-900">
                            ⚠️ Bias detected: {(item.biasScore * 100).toFixed(1)}%
                          </p>
                        </div>
                      )}
                    </Card>
                  ))}
                </TabsContent>

                <TabsContent value="gender" className="space-y-4 mt-4">
                  {getAnalyticsByDimension('gender').map((item) => (
                    <Card key={item.label} className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-medium capitalize">{item.label}</h3>
                        <Badge variant="outline">{item.count} predictions</Badge>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground">Avg Hb</p>
                          <p className="text-sm font-medium">{item.avgHb.toFixed(1)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Avg HbA1c</p>
                          <p className="text-sm font-medium">{item.avgHbA1c.toFixed(1)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Accuracy</p>
                          <p className="text-sm font-medium">{(item.accuracy * 100).toFixed(1)}%</p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </TabsContent>

                <TabsContent value="ethnicity" className="space-y-4 mt-4">
                  {getAnalyticsByDimension('ethnicity').map((item) => (
                    <Card key={item.label} className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-medium capitalize">{item.label}</h3>
                        <div className="flex gap-2">
                          <Badge variant="outline">{item.count} predictions</Badge>
                          <Badge 
                            variant={item.biasScore > 0.1 ? "destructive" : "secondary"}
                            className="text-xs"
                          >
                            Bias: {(item.biasScore * 100).toFixed(1)}%
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Model Accuracy</span>
                          <span className="text-xs font-medium">{(item.accuracy * 100).toFixed(1)}%</span>
                        </div>
                        <Progress value={item.accuracy * 100} className="h-2" />
                      </div>
                    </Card>
                  ))}
                </TabsContent>

                <TabsContent value="region" className="space-y-4 mt-4">
                  {getAnalyticsByDimension('region').map((item) => (
                    <Card key={item.label} className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4 text-muted-foreground" />
                          <h3 className="font-medium capitalize">{item.label.replace('_', ' ')}</h3>
                        </div>
                        <Badge variant="outline">{item.count} predictions</Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground">Avg Hemoglobin</p>
                          <p className="text-sm font-medium">{item.avgHb.toFixed(1)} g/dL</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Model Accuracy</p>
                          <p className="text-sm font-medium">{(item.accuracy * 100).toFixed(1)}%</p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </TabsContent>

                <TabsContent value="chronic" className="space-y-4 mt-4">
                  <Card className="p-4">
                    <h3 className="font-medium mb-3">Chronic Patient Statistics</h3>
                    <div className="space-y-3">
                      {analytics.slice(0, 5).map((item) => (
                        <div key={item.id} className="flex items-center justify-between">
                          <span className="text-sm">{item.age_group} - {item.ethnicity}</span>
                          <Badge variant="outline">
                            {item.chronic_patient_count} chronic patients
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </Card>
                </TabsContent>
              </>
            )}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
