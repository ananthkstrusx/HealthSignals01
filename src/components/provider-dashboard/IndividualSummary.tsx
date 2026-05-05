
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Users, FileText, TrendingUp, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganizations } from '@/hooks/useOrganizations';
import { useQuery } from '@tanstack/react-query';

const IndividualSummary: React.FC = () => {
  const { user } = useAuth();
  const { getUserOrganization } = useOrganizations();
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [reportType, setReportType] = useState('aggregated');

  useEffect(() => {
    if (user?.id) {
      getUserOrganization(user.id).then(setOrganizationId);
    }
  }, [user?.id, getUserOrganization]);

  // Fetch real compliance data
  const { data: complianceHeatmap = [] } = useQuery({
    queryKey: ['compliance-heatmap', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data: complianceData } = await supabase
        .from('behavioral_compliance')
        .select('category, compliance_percentage')
        .eq('organization_id', organizationId);

      if (complianceData?.length) {
        return complianceData.map(item => ({
          behavior: item.category,
          compliance: item.compliance_percentage,
          color: item.compliance_percentage > 75 ? '#10b981' : 
                 item.compliance_percentage > 50 ? '#f59e0b' : '#ef4444'
        }));
      }

      // If no compliance data, return empty array
      return [];
    },
    enabled: !!organizationId
  });

  // Fetch real score distribution
  const { data: scoreDistribution = [] } = useQuery({
    queryKey: ['score-distribution', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id')
        .eq('organization_id', organizationId)
        .eq('is_active', true);

      if (!profiles?.length) return [];

      const { data: wellbeingScores } = await supabase
        .from('ai_wellbeing_scores')
        .select('overall_score')
        .in('user_id', profiles.map(p => p.id));

      if (!wellbeingScores?.length) return [];

      // Group scores into ranges
      const ranges = {
        '90-100': 0,
        '80-89': 0,
        '70-79': 0,
        '60-69': 0,
        '50-59': 0,
        '<50': 0
      };

      wellbeingScores.forEach(score => {
        const s = score.overall_score || 0;
        if (s >= 90) ranges['90-100']++;
        else if (s >= 80) ranges['80-89']++;
        else if (s >= 70) ranges['70-79']++;
        else if (s >= 60) ranges['60-69']++;
        else if (s >= 50) ranges['50-59']++;
        else ranges['<50']++;
      });

      const total = wellbeingScores.length;
      return Object.entries(ranges).map(([range, count]) => ({
        range,
        count,
        percentage: Math.round((count / total) * 100)
      }));
    },
    enabled: !!organizationId
  });

  // Fetch real health flags
  const { data: flagsAggregation = [] } = useQuery({
    queryKey: ['health-flags', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id')
        .eq('organization_id', organizationId)
        .eq('is_active', true);

      if (!profiles?.length) return [];

      // Get symptom assessments for common health flags
      const { data: symptoms } = await supabase
        .from('symptom_assessments')
        .select('symptoms, severity_score')
        .in('user_id', profiles.map(p => p.id))
        .gte('assessment_date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      // Aggregate common symptoms
      const flagCounts: { [key: string]: number } = {};
      const totalUsers = profiles.length;

      symptoms?.forEach(symptom => {
        if (symptom.symptoms && typeof symptom.symptoms === 'object') {
          // Handle symptoms as a JSON object with potential list property
          let symptomList: string[] = [];
          
          if (Array.isArray(symptom.symptoms)) {
            symptomList = symptom.symptoms as string[];
          } else if (symptom.symptoms && typeof symptom.symptoms === 'object' && 'list' in symptom.symptoms) {
            const listValue = (symptom.symptoms as any).list;
            if (Array.isArray(listValue)) {
              symptomList = listValue;
            }
          }
          
          symptomList.forEach((s: string) => {
            const normalizedSymptom = s.toLowerCase();
            if (normalizedSymptom.includes('sleep') || normalizedSymptom.includes('insomnia')) {
              flagCounts['Poor Sleep Quality'] = (flagCounts['Poor Sleep Quality'] || 0) + 1;
            } else if (normalizedSymptom.includes('stress') || normalizedSymptom.includes('anxiety')) {
              flagCounts['High Stress Levels'] = (flagCounts['High Stress Levels'] || 0) + 1;
            } else if (normalizedSymptom.includes('fatigue') || normalizedSymptom.includes('tired')) {
              flagCounts['Fatigue'] = (flagCounts['Fatigue'] || 0) + 1;
            } else if (normalizedSymptom.includes('pain')) {
              flagCounts['Chronic Pain'] = (flagCounts['Chronic Pain'] || 0) + 1;
            }
          });
        }
      });

      return Object.entries(flagCounts).map(([flag, count]) => ({
        flag,
        count,
        percentage: Math.round((count / totalUsers) * 100)
      })).sort((a, b) => b.count - a.count);
    },
    enabled: !!organizationId
  });

  const generateReport = () => {
    console.log(`Generating ${reportType} report for group: ${selectedGroup || 'All Users'}`);
  };

  return (
    <div className="space-y-6">
      {/* Privacy Notice */}
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          <strong>Privacy Compliance:</strong> All data shown is de-identified and aggregated to protect individual privacy. 
          Identifiable data requests require clinical supervisor approval and explicit user consent.
        </AlertDescription>
      </Alert>

      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Report Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Group</label>
              <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                <SelectTrigger>
                  <SelectValue placeholder="All Users" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="department-a">Department A</SelectItem>
                  <SelectItem value="department-b">Department B</SelectItem>
                  <SelectItem value="remote-workers">Remote Workers</SelectItem>
                  <SelectItem value="high-risk">High Risk Group</SelectItem>
                  <SelectItem value="new-employees">New Employees</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Report Type</label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="aggregated">Aggregated Summary</SelectItem>
                  <SelectItem value="trends">Trend Analysis</SelectItem>
                  <SelectItem value="compliance">Compliance Report</SelectItem>
                  <SelectItem value="risk-assessment">Risk Assessment</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button onClick={generateReport} className="w-full">
                Generate Report
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compliance Patterns Heatmap */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Compliance Patterns by Behavior Type
            </CardTitle>
          </CardHeader>
          <CardContent>
            {complianceHeatmap.length > 0 ? (
              <div className="space-y-3">
                {complianceHeatmap.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm font-medium w-24">{item.behavior}</span>
                    <div className="flex-1 mx-4">
                      <div className="w-full bg-gray-200 rounded-full h-6 relative">
                        <div 
                          className="h-6 rounded-full flex items-center justify-end pr-2"
                          style={{
                            width: `${item.compliance}%`,
                            backgroundColor: item.color
                          }}
                        >
                          <span className="text-white text-xs font-medium">
                            {item.compliance}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                No compliance data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Score Distribution Bell Curve */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Wellbeing Score Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scoreDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={scoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value, name) => [
                      name === 'count' ? `${value} users` : `${value}%`,
                      name === 'count' ? 'Count' : 'Percentage'
                    ]}
                  />
                  <Bar dataKey="count" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No wellbeing score data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Health Flags */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Common Health Flags (Aggregated)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {flagsAggregation.length > 0 ? (
              <div className="space-y-4">
                {flagsAggregation.map((flag, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="space-y-1">
                      <span className="font-medium">{flag.flag}</span>
                      <div className="text-sm text-muted-foreground">
                        {flag.count} users affected ({flag.percentage}%)
                      </div>
                    </div>
                    <Badge 
                      variant={
                        flag.percentage > 25 ? 'destructive' : 
                        flag.percentage > 15 ? 'default' : 'secondary'
                      }
                    >
                      {flag.percentage}%
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                No health flag data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Request Identifiable Data */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Request Detailed Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                Clinical supervisors and consented care managers can request identifiable data with proper authorization.
              </AlertDescription>
            </Alert>
            
            <div className="space-y-3">
              <Button variant="outline" className="w-full justify-start">
                Request Individual Risk Assessment
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Request Detailed Health Patterns
              </Button>
              <Button variant="outline" className="w-full justify-start">
                Request Intervention Recommendations
              </Button>
            </div>

            <div className="text-xs text-muted-foreground mt-4">
              * All requests require proper authorization and user consent
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default IndividualSummary;
