import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, Users, Target, Brain, Plus } from 'lucide-react';
import BehavioralAnalytics from './BehavioralAnalytics';
import BehavioralNudgeCreator from './BehavioralNudgeCreator';
import BehavioralRewardCreator from './BehavioralRewardCreator';

const ComplianceMetrics: React.FC = () => {
  const { toast } = useToast();

  // Keep existing compliance metrics query
  const { data: complianceData = [], isLoading, refetch } = useQuery({
    queryKey: ['compliance-metrics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('compliance_metrics')
        .select('*')
        .order('period_start', { ascending: false })
        .limit(10);
        
      if (error) {
        console.error('Error fetching compliance metrics:', error);
        toast({
          variant: "destructive",
          title: "Error fetching compliance data",
          description: error.message,
        });
        return [];
      }
      
      return data || [];
    }
  });

  const handleRefresh = () => {
    refetch();
    toast({
      title: "Data refreshed",
      description: "Compliance metrics have been updated",
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-muted-foreground">
              Loading behavioral compliance data...
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Behavioral Compliance Dashboard</h2>
          <p className="text-muted-foreground">
            Monitor compliance using evidence-based behavioral economics principles
          </p>
        </div>
        <Button onClick={handleRefresh} variant="outline">
          <TrendingUp className="h-4 w-4 mr-2" />
          Refresh Data
        </Button>
      </div>

      <Tabs defaultValue="analytics" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="analytics">Behavioral Analytics</TabsTrigger>
          <TabsTrigger value="nudges">Create Nudges</TabsTrigger>
          <TabsTrigger value="rewards">Create Rewards</TabsTrigger>
        </TabsList>
        
        <TabsContent value="analytics" className="space-y-4">
          <BehavioralAnalytics />
          
          {/* Legacy compliance metrics if available */}
          {complianceData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Legacy Compliance Metrics</CardTitle>
                <CardDescription>
                  Historical compliance data from previous tracking methods
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {complianceData.map((metric) => (
                    <div key={metric.id} className="flex justify-between items-center p-3 border rounded">
                      <div>
                        <div className="font-medium">{metric.metric_name}</div>
                        <div className="text-sm text-muted-foreground">
                          Period: {new Date(metric.period_start).toLocaleDateString()} - {new Date(metric.period_end).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">{metric.current_value}%</div>
                        {metric.target_value && (
                          <div className="text-sm text-muted-foreground">
                            Target: {metric.target_value}%
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="nudges" className="space-y-4">
          <BehavioralNudgeCreator onNudgeCreated={refetch} />
        </TabsContent>
        
        <TabsContent value="rewards" className="space-y-4">
          <BehavioralRewardCreator onRewardCreated={refetch} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ComplianceMetrics;
