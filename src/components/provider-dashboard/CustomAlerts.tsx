import React, { memo,  useState, useEffect  } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  AlertTriangle, 
  Bell, 
  CheckCircle, 
  Clock, 
  Users, 
  Brain,
  Heart,
  Calendar,
  Settings,
  Plus
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganizations } from '@/hooks/useOrganizations';
import { useQuery } from '@tanstack/react-query';

const CustomAlerts: React.FC = () => {
  const { user } = useAuth();
  const { getUserOrganization } = useOrganizations();
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('alerts');

  useEffect(() => {
    if (user?.id) {
      getUserOrganization(user.id).then(setOrganizationId);
    }
  }, [user?.id, getUserOrganization]);

  // Fetch real dashboard alerts
  const { data: realAlerts = [], isLoading } = useQuery({
    queryKey: ['dashboard-alerts', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data: alerts } = await supabase
        .from('dashboard_alerts')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      return alerts || [];
    },
    enabled: !!organizationId
  });

  // Generate automated alerts based on real data
  const { data: automatedAlerts = [] } = useQuery({
    queryKey: ['automated-alerts', organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, date_of_birth')
        .eq('organization_id', organizationId)
        .eq('is_active', true);

      if (!profiles?.length) return [];

      const alerts = [];

      // Check for low wellbeing scores
      const { data: lowScores } = await supabase
        .from('ai_wellbeing_scores')
        .select('user_id, overall_score')
        .in('user_id', profiles.map(p => p.id))
        .lt('overall_score', 60);

      if (lowScores?.length) {
        alerts.push({
          id: 1,
          type: 'Low Wellbeing Alert',
          target: `${lowScores.length} users`,
          message: `${lowScores.length} users showing wellbeing scores below 60`,
          priority: 'high',
          status: 'active',
          createdAt: new Date().toISOString(),
          recommendedAction: 'Schedule wellness check-ins and support interventions',
          affectedUsers: lowScores.length
        });
      }

      // Check for high stress symptoms
      const { data: stressSymptoms } = await supabase
        .from('symptom_assessments')
        .select('user_id, symptoms')
        .in('user_id', profiles.map(p => p.id))
        .gte('assessment_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      const stressUsers = stressSymptoms?.filter(s => 
        JSON.stringify(s.symptoms).toLowerCase().includes('stress') ||
        JSON.stringify(s.symptoms).toLowerCase().includes('anxiety')
      ).length || 0;

      if (stressUsers > 0) {
        alerts.push({
          id: 2,
          type: 'High Stress Levels',
          target: `${stressUsers} users`,
          message: `${stressUsers} users reporting stress-related symptoms this week`,
          priority: 'medium',
          status: 'pending',
          createdAt: new Date().toISOString(),
          recommendedAction: 'Implement stress management programs and mindfulness workshops',
          affectedUsers: stressUsers
        });
      }

      // Check for inactive users
      const { data: recentActivity } = await supabase
        .from('ai_biomarker_readings')
        .select('user_id')
        .in('user_id', profiles.map(p => p.id))
        .gte('created_at', new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString());

      const activeUserIds = new Set(recentActivity?.map(a => a.user_id) || []);
      const inactiveUsers = profiles.length - activeUserIds.size;

      if (inactiveUsers > 0) {
        alerts.push({
          id: 3,
          type: 'Low Engagement',
          target: `${inactiveUsers} inactive users`,
          message: `${inactiveUsers} users haven't engaged with the platform in the last 2 weeks`,
          priority: 'medium',
          status: 'pending',
          createdAt: new Date().toISOString(),
          recommendedAction: 'Send re-engagement campaigns and check user experience',
          affectedUsers: inactiveUsers
        });
      }

      return alerts;
    },
    enabled: !!organizationId
  });

  // Fetch alert summary counts
  const { data: alertCounts } = useQuery({
    queryKey: ['alert-counts', organizationId],
    queryFn: async () => {
      const totalAlerts = realAlerts.length + automatedAlerts.length;
      const urgentAlerts = automatedAlerts.filter(a => a.priority === 'high').length;
      const thisWeekAlerts = automatedAlerts.filter(a => {
        const alertDate = new Date(a.createdAt);
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        return alertDate > weekAgo;
      }).length;

      return {
        active: totalAlerts,
        urgent: urgentAlerts,
        thisWeek: thisWeekAlerts,
        completed: 0 // Would track resolved alerts
      };
    },
    enabled: !!organizationId
  });

  const upcomingRecommendations = [
    {
      title: 'Quarterly Wellness Survey',
      description: 'Deploy comprehensive wellness assessment to all active users',
      scheduledFor: '2024-02-01',
      type: 'survey'
    },
    {
      title: 'Health Screening Campaign',
      description: 'Based on risk assessments, schedule preventive health screenings',
      scheduledFor: '2024-01-25',
      type: 'screening'
    }
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50';
      case 'medium': return 'text-orange-600 bg-orange-50';
      case 'low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'urgent': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'active': return <Bell className="h-4 w-4 text-orange-500" />;
      case 'pending': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      default: return <Bell className="h-4 w-4" />;
    }
  };

  const CreateAlertDialog = () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Custom Alert
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Custom Alert Rule</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Alert Type</label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Select alert type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="threshold">Threshold Alert</SelectItem>
                <SelectItem value="trend">Trend Alert</SelectItem>
                <SelectItem value="compliance">Compliance Alert</SelectItem>
                <SelectItem value="engagement">Engagement Alert</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Target Group</label>
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Select target group" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="department">Specific Department</SelectItem>
                <SelectItem value="risk-level">Risk Level</SelectItem>
                <SelectItem value="custom">Custom Criteria</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Trigger Condition</label>
            <Input placeholder="e.g., Wellbeing score < 60 for 7 days" />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Recommended Action</label>
            <Textarea placeholder="Describe the recommended intervention or action" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Frequency</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button className="flex-1">Create Alert</Button>
            <Button variant="outline" className="flex-1">Cancel</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  if (isLoading) {
    return <div className="flex items-center justify-center p-6">Loading alerts...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header with Actions */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Custom Alerts & Recommendations</h2>
          <p className="text-muted-foreground">Real-time health alerts and automated recommendations</p>
        </div>
        <CreateAlertDialog />
      </div>

      {/* Alert Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Alerts</p>
                <p className="text-2xl font-bold">{alertCounts?.active || 0}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Urgent Actions</p>
                <p className="text-2xl font-bold">{alertCounts?.urgent || 0}</p>
              </div>
              <Bell className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">This Week</p>
                <p className="text-2xl font-bold">{alertCounts?.thisWeek || 0}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold">{alertCounts?.completed || 0}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real Dashboard Alerts */}
      {realAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              System Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {realAlerts.map((alert) => (
                <div key={alert.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {getStatusIcon('active')}
                      <div>
                        <h4 className="font-medium">{alert.alert_type}</h4>
                        <p className="text-sm text-muted-foreground">System Alert</p>
                      </div>
                    </div>
                    <Badge className={getPriorityColor(alert.severity)}>
                      {alert.severity}
                    </Badge>
                  </div>

                  <Alert>
                    <AlertDescription>{alert.message}</AlertDescription>
                  </Alert>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-xs text-muted-foreground">
                      Created: {new Date(alert.created_at).toLocaleDateString()}
                    </span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        Dismiss
                      </Button>
                      <Button size="sm">
                        Take Action
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Automated Suggestions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Automated Health Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          {automatedAlerts.length > 0 ? (
            <div className="space-y-4">
              {automatedAlerts.map((alert) => (
                <div key={alert.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(alert.status)}
                      <div>
                        <h4 className="font-medium">{alert.type}</h4>
                        <p className="text-sm text-muted-foreground">{alert.target}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getPriorityColor(alert.priority)}>
                        {alert.priority}
                      </Badge>
                      <Badge variant="outline" className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {alert.affectedUsers}
                      </Badge>
                    </div>
                  </div>

                  <Alert>
                    <AlertDescription>{alert.message}</AlertDescription>
                  </Alert>

                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-sm">
                      <strong>Recommended Action:</strong> {alert.recommendedAction}
                    </p>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-xs text-muted-foreground">
                      Generated: {new Date(alert.createdAt).toLocaleDateString()}
                    </span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline">
                        Dismiss
                      </Button>
                      <Button size="sm">
                        Take Action
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              No automated alerts generated for your organization
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upcoming Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Upcoming Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            {upcomingRecommendations.map((rec, index) => (
              <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-1">
                  <h4 className="font-medium">{rec.title}</h4>
                  <p className="text-sm text-muted-foreground">{rec.description}</p>
                  <p className="text-xs text-blue-600">
                    Scheduled for: {new Date(rec.scheduledFor).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">
                    Reschedule
                  </Button>
                  <Button size="sm">
                    Approve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Alert Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Alert Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-medium">Threshold Settings</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">High Risk Threshold</span>
                  <Input className="w-20" defaultValue="< 50" />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Low Engagement Alert</span>
                  <Input className="w-20" defaultValue="< 30%" />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Sleep Quality Alert</span>
                  <Input className="w-20" defaultValue="< 60%" />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-medium">Notification Settings</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Email Notifications</span>
                  <Button size="sm" variant="outline">Configure</Button>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Dashboard Alerts</span>
                  <Button size="sm" variant="outline">Configure</Button>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Report Integration</span>
                  <Button size="sm" variant="outline">Configure</Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CustomAlerts;
