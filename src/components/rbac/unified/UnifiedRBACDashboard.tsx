import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  Users, 
  Shield, 
  Building2, 
  Clock, 
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  UserPlus,
  Activity
} from 'lucide-react';
import { AdvancedUserFilters } from './AdvancedUserFilters';
import { BulkOperationsPanel } from './BulkOperationsPanel';
import { UserDetailsDialog } from './UserDetailsDialog';
import { TrialUsersDialog } from './TrialUsersDialog';
import { OrganizationsDialog } from './OrganizationsDialog';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  trialUsers: number;
  expiredTrialUsers: number;
  totalOrganizations: number;
  recentActivity: number;
}

interface RecentUser {
  id: string;
  first_name: string;
  last_name: string;
  contact_email: string;
  role: string;
  created_at: string;
  organization_id: string | null;
}

export const UnifiedRBACDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    activeUsers: 0,
    trialUsers: 0,
    expiredTrialUsers: 0,
    totalOrganizations: 0,
    recentActivity: 0,
  });
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Dialog states
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [userDialogFilter, setUserDialogFilter] = useState<'all' | 'active' | 'recent'>('all');
  const [trialDialogOpen, setTrialDialogOpen] = useState(false);
  const [trialDialogFilter, setTrialDialogFilter] = useState<'active' | 'expired'>('active');
  const [orgDialogOpen, setOrgDialogOpen] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch total users
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Fetch trial users
      const { data: trialData } = await supabase
        .from('trial_patient_settings')
        .select('user_id, trial_end_date');

      const now = new Date();
      const activeTrials = trialData?.filter(t => new Date(t.trial_end_date) > now) || [];
      const expiredTrials = trialData?.filter(t => new Date(t.trial_end_date) <= now) || [];

      // Fetch organizations
      const { count: totalOrgs } = await supabase
        .from('organizations')
        .select('*', { count: 'exact', head: true });

      // SECURITY FIX: Fetch recent users (last 7 days) with roles from user_roles
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const { data: recentProfiles, error: recentError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email, created_at, organization_id')
        .gte('created_at', sevenDaysAgo.toISOString())
        .order('created_at', { ascending: false })
        .limit(5);

      if (recentError) throw recentError;

      // Fetch roles for recent users
      const recentUserIds = (recentProfiles || []).map(p => p.id);
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', recentUserIds);

      const rolesMap = new Map((rolesData || []).map(r => [r.user_id, r.role]));

      const recentData = (recentProfiles || []).map(profile => ({
        ...profile,
        role: rolesMap.get(profile.id) || 'unknown'
      }));

      setStats({
        totalUsers: totalUsers || 0,
        activeUsers: (totalUsers || 0) - expiredTrials.length,
        trialUsers: activeTrials.length,
        expiredTrialUsers: expiredTrials.length,
        totalOrganizations: totalOrgs || 0,
        recentActivity: recentData?.length || 0,
      });

      setRecentUsers(recentData);
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleTileClick = (tileType: string) => {
    switch (tileType) {
      case 'totalUsers':
        setUserDialogFilter('all');
        setUserDialogOpen(true);
        break;
      case 'activeUsers':
        setUserDialogFilter('active');
        setUserDialogOpen(true);
        break;
      case 'trialUsers':
        setTrialDialogFilter('active');
        setTrialDialogOpen(true);
        break;
      case 'expiredTrials':
        setTrialDialogFilter('expired');
        setTrialDialogOpen(true);
        break;
      case 'organizations':
        setOrgDialogOpen(true);
        break;
      case 'recentActivity':
        setUserDialogFilter('recent');
        setUserDialogOpen(true);
        break;
    }
  };

  const statCards = [
    {
      id: 'totalUsers',
      title: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      description: 'All registered users',
      color: 'text-blue-500',
    },
    {
      id: 'activeUsers',
      title: 'Active Users',
      value: stats.activeUsers,
      icon: CheckCircle,
      description: 'Users with valid access',
      color: 'text-green-500',
    },
    {
      id: 'trialUsers',
      title: 'Trial Users',
      value: stats.trialUsers,
      icon: Clock,
      description: 'Active trial periods',
      color: 'text-yellow-500',
    },
    {
      id: 'organizations',
      title: 'Organizations',
      value: stats.totalOrganizations,
      icon: Building2,
      description: 'Registered organizations',
      color: 'text-purple-500',
    },
    {
      id: 'expiredTrials',
      title: 'Expired Trials',
      value: stats.expiredTrialUsers,
      icon: AlertTriangle,
      description: 'Require attention',
      color: 'text-red-500',
    },
    {
      id: 'recentActivity',
      title: 'Recent Activity',
      value: stats.recentActivity,
      icon: Activity,
      description: 'New users (7 days)',
      color: 'text-indigo-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-6 w-6" />
          RBAC Dashboard
        </h2>
        <p className="text-muted-foreground">
          Comprehensive overview of your access control and user management
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((stat, index) => (
          <Card 
            key={index} 
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => handleTileClick(stat.id)}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{loading ? '...' : stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
              <p className="text-xs text-primary mt-1 font-medium">Click to view details →</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Alerts */}
      {stats.expiredTrialUsers > 0 && (
        <Card className="border-yellow-500">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-600">
              <AlertTriangle className="h-5 w-5" />
              Action Required
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              {stats.expiredTrialUsers} trial user{stats.expiredTrialUsers > 1 ? 's have' : ' has'} expired and may need attention. 
              Visit the Trial Users tab to extend or convert them to permanent access.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Recent Users */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Recent Users
          </CardTitle>
          <CardDescription>Users created in the last 7 days</CardDescription>
        </CardHeader>
        <CardContent>
          {recentUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No recent users
            </p>
          ) : (
            <div className="space-y-3">
              {recentUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-3 rounded-md border">
                  <div>
                    <div className="font-medium">
                      {user.first_name} {user.last_name}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {user.contact_email}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{user.role}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(user.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Advanced Filters */}
      <AdvancedUserFilters />

      {/* Bulk Operations */}
      <BulkOperationsPanel />

      {/* Dialogs */}
      <UserDetailsDialog
        open={userDialogOpen}
        onOpenChange={setUserDialogOpen}
        filterType={userDialogFilter}
        onRefresh={fetchDashboardData}
      />
      
      <TrialUsersDialog
        open={trialDialogOpen}
        onOpenChange={setTrialDialogOpen}
        filterType={trialDialogFilter}
        onRefresh={fetchDashboardData}
      />
      
      <OrganizationsDialog
        open={orgDialogOpen}
        onOpenChange={setOrgDialogOpen}
        onRefresh={fetchDashboardData}
      />
    </div>
  );
};
