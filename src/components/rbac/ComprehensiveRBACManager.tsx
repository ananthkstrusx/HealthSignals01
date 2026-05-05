
import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from '@/components/ui/button';
import { RefreshCw, Building2, Users, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { RBACMobileLayout } from './RBACMobileLayout';
import { MobileRBACTabs } from './MobileRBACTabs';
import { OrganizationList } from './organization-management/OrganizationList';
import { CreateOrganizationForm } from './organization-management/CreateOrganizationForm';
import { UserList } from './user-management/UserList';
import { AddUserForm } from './user-manager/AddUserForm';
import { RolePermissionManager } from './RolePermissionManager';
import { UserRole } from '@/types/user';

interface Organization {
  id: string;
  name: string;
  access_code: string;
  created_at: string;
  user_count?: number;
}

interface User {
  id: string;
  contact_email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  organization_id: string | null;
  is_active: boolean;
  created_at: string;
}

export const ComprehensiveRBACManager: React.FC = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('organizations');
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrganizations = async () => {
    try {
      // Fetch organizations with user count
      const { data: orgsData, error: orgsError } = await supabase
        .from('organizations')
        .select('*')
        .order('name');

      if (orgsError) throw orgsError;

      // Get user counts for each organization
      const orgsWithCounts = await Promise.all(
        (orgsData || []).map(async (org) => {
          const { count, error: countError } = await supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true })
            .eq('organization_id', org.id);

          if (countError) {
            console.error('Error counting users for org:', org.id, countError);
            return { ...org, user_count: 0 };
          }

          return { ...org, user_count: count || 0 };
        })
      );

      setOrganizations(orgsWithCounts);
    } catch (error) {
      console.error('Error fetching organizations:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch organizations',
        variant: 'destructive'
      });
    }
  };

  const fetchUsers = async () => {
    try {
      // SECURITY FIX: Fetch profiles and roles separately
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, contact_email, first_name, last_name, organization_id, is_active, created_at')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch roles from user_roles table
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('user_id, role');

      const rolesMap = new Map((rolesData || []).map(r => [r.user_id, r.role]));

      console.log('Fetched users:', profilesData);
      
      // Ensure role is properly typed as UserRole
      const typedUsers: User[] = (profilesData || []).map(user => ({
        id: user.id,
        contact_email: user.contact_email || '',
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        role: (rolesMap.get(user.id) || 'patient') as UserRole,
        organization_id: user.organization_id,
        is_active: user.is_active ?? true,
        created_at: user.created_at
      }));
      
      setUsers(typedUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch users',
        variant: 'destructive'
      });
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchOrganizations(), fetchUsers()]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleRefresh = () => {
    toast({
      title: 'Refreshing Data',
      description: 'Updating organizations and users...',
    });
    fetchAllData();
  };

  const headerActions = (
    <Button 
      onClick={handleRefresh} 
      variant="outline" 
      size="sm"
      disabled={loading}
      className="flex items-center gap-2"
    >
      <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
      Refresh
    </Button>
  );

  const badges = [
    { label: `${organizations.length} Organizations`, variant: 'default' as const, icon: Building2 },
    { label: `${users.length} Users`, variant: 'secondary' as const, icon: Users },
    { label: 'Full CRUD', variant: 'outline' as const, icon: Shield }
  ];

  const organizationsContent = (
    <div className="space-y-6">
      <CreateOrganizationForm onOrganizationCreated={fetchOrganizations} />
      <OrganizationList 
        organizations={organizations} 
        onOrganizationUpdate={fetchAllData}
      />
    </div>
  );

  const usersContent = (
    <div className="space-y-6">
      <AddUserForm 
        organizations={organizations} 
        onUserCreated={fetchUsers}
      />
      <UserList 
        users={users} 
        organizations={organizations}
        onUserUpdate={fetchUsers}
      />
    </div>
  );

  const permissionsContent = <RolePermissionManager />;

  const tabItems = [
    {
      value: 'organizations',
      label: 'Organizations',
      icon: Building2,
      content: organizationsContent,
      badge: String(organizations.length)
    },
    {
      value: 'users',
      label: 'Users',
      icon: Users,
      content: usersContent,
      badge: String(users.length)
    },
    {
      value: 'permissions',
      label: 'Role Permissions',
      icon: Shield,
      content: permissionsContent
    }
  ];

  return (
    <RBACMobileLayout
      title="Comprehensive RBAC Management"
      description="Manage organizations, users, and roles with full CRUD operations and advanced permission controls"
      icon={Shield}
      badges={badges}
      headerActions={headerActions}
    >
      <MobileRBACTabs
        tabs={tabItems}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
    </RBACMobileLayout>
  );
};
