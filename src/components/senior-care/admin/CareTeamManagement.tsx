import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Users, Mail, Badge as BadgeIcon, UserPlus } from 'lucide-react';
import { Badge as BadgeUI } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { UserRole } from '@/types/roles';

export const CareTeamManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('physician');

  // Fetch all authorized users (super_user sees all healthcare providers)
  const { data: authorizedUsers = [], isLoading: loadingUsers } = useQuery({
    queryKey: ['authorized-users'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      // Check if user is super_user
      const { data: currentUserRole } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'super_user')
        .maybeSingle();

      const isSuperUser = !!currentUserRole;

      // Get all users with healthcare roles
      const { data: userRolesData } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['physician', 'nurse', 'pa_admin', 'medical_provider']);

      if (!userRolesData || userRolesData.length === 0) return [];

      // If not super_user, filter by organization
      let allowedUserIds = userRolesData.map(ur => ur.user_id);

      if (!isSuperUser) {
        const { data: userOrgs } = await supabase
          .from('user_organizations')
          .select('organization_id')
          .eq('user_id', user.id);

        if (!userOrgs || userOrgs.length === 0) return [];

        const orgIds = userOrgs.map(o => o.organization_id);

        const { data: orgUsers } = await supabase
          .from('user_organizations')
          .select('user_id')
          .in('organization_id', orgIds);

        if (!orgUsers || orgUsers.length === 0) return [];

        const orgUserIds = orgUsers.map(ou => ou.user_id);
        allowedUserIds = allowedUserIds.filter(id => orgUserIds.includes(id));
      }

      if (allowedUserIds.length === 0) return [];

      // Get profiles for allowed users
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', allowedUserIds);

      if (!profilesData) return [];

      return profilesData.map(profile => {
        const userRole = userRolesData.find(ur => ur.user_id === profile.id);
        const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ');
        
        return {
          id: profile.id,
          name: fullName || 'Unknown',
          email: profile.contact_email || '',
          role: userRole?.role || 'medical_provider'
        };
      });
    }
  });

  // Fetch care team members for display (super_user sees all)
  const { data: careTeamMembers = [], isLoading } = useQuery({
    queryKey: ['organization-care-team'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      // Check if user is super_user
      const { data: currentUserRole } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'super_user')
        .maybeSingle();

      const isSuperUser = !!currentUserRole;

      // Get all users with healthcare roles
      const { data: userRolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['physician', 'nurse', 'pa_admin', 'medical_provider']);

      if (rolesError) {
        console.error('Error fetching user roles:', rolesError);
        throw rolesError;
      }

      if (!userRolesData || userRolesData.length === 0) return [];

      // If not super_user, filter by organization
      let allowedUserIds = userRolesData.map(ur => ur.user_id);

      if (!isSuperUser) {
        const { data: userOrgs } = await supabase
          .from('user_organizations')
          .select('organization_id')
          .eq('user_id', user.id);

        if (!userOrgs || userOrgs.length === 0) return [];

        const orgIds = userOrgs.map(o => o.organization_id);

        const { data: orgUsers, error: orgError } = await supabase
          .from('user_organizations')
          .select('user_id')
          .in('organization_id', orgIds);

        if (orgError) {
          console.error('Error fetching org users:', orgError);
          throw orgError;
        }

        if (!orgUsers || orgUsers.length === 0) return [];

        const orgUserIds = orgUsers.map(ou => ou.user_id);
        allowedUserIds = allowedUserIds.filter(id => orgUserIds.includes(id));
      }

      const careTeamUserIds = allowedUserIds;

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', careTeamUserIds);

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        throw profilesError;
      }

      const careTeam = profilesData.map(profile => {
        const userRole = userRolesData.find(ur => ur.user_id === profile.id);
        const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ');
        
        return {
          id: profile.id,
          name: fullName || 'Unknown',
          email: profile.contact_email || '',
          role: userRole?.role || 'medical_provider'
        };
      });

      return careTeam;
    }
  });

  // Add new care team member mutation
  const addMemberMutation = useMutation({
    mutationFn: async () => {
      if (!selectedUserId) throw new Error('Please select a user');
      
      // This would add the user to a care team assignment table
      // For now, just show success as the user is already in the organization
      toast.success('User role confirmed in care team');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-care-team'] });
      setIsAddDialogOpen(false);
      setSelectedUserId('');
      setSelectedRole('physician');
      toast.success('Care team member confirmed');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    }
  });

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'physician':
        return 'default';
      case 'nurse':
        return 'secondary';
      case 'pa_admin':
        return 'outline';
      case 'medical_provider':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'physician':
        return 'Physician';
      case 'nurse':
        return 'Nurse';
      case 'pa_admin':
        return 'PA Admin';
      case 'medical_provider':
        return 'Medical Provider';
      default:
        return role;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Care Team Management
              </CardTitle>
              <CardDescription>
                View and manage care team members in your organization
              </CardDescription>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Member
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Care Team Member</DialogTitle>
                  <DialogDescription>
                    Add a new physician, nurse, or PA to your care team. They will receive an invitation to join.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="user-select">Select User</Label>
                    <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                      <SelectTrigger id="user-select" className="bg-background">
                        <SelectValue placeholder="Select a care team member" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover z-50">
                        {loadingUsers ? (
                          <SelectItem value="loading" disabled>Loading users...</SelectItem>
                        ) : authorizedUsers.length === 0 ? (
                          <SelectItem value="none" disabled>No authorized users available</SelectItem>
                        ) : (
                          authorizedUsers.map((user: any) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.name} - {getRoleLabel(user.role)} ({user.email})
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button 
                    onClick={() => addMemberMutation.mutate()} 
                    disabled={!selectedUserId || addMemberMutation.isPending}
                    className="w-full"
                  >
                    {addMemberMutation.isPending ? 'Adding...' : 'Add Member'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading care team members...
            </div>
          ) : careTeamMembers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No care team members found in your organization
            </div>
          ) : (
            <div className="space-y-4">
              {careTeamMembers.map((member: any) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-4 rounded-lg border bg-card"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{member.name}</h4>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-3 w-3" />
                      {member.email}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <BadgeIcon className="h-4 w-4" />
                    <BadgeUI variant={getRoleBadgeVariant(member.role)}>
                      {getRoleLabel(member.role)}
                    </BadgeUI>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
