import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { UserCircle, Search, Shield, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/user';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentUserRole } from '@/hooks/useCurrentUserRole';
import { canAssignRole, getRoleAssignmentDenialReason, getAssignableRoles } from '@/utils/roleHierarchy';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface UserWithRole {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  organization_name?: string;
  is_active?: boolean;
}

const roleOptions: { value: UserRole; label: string; description: string }[] = [
  { value: 'patient', label: 'Patient', description: 'Basic viewing access' },
  { value: 'senior', label: 'Senior', description: 'View access for seniors' },
  { value: 'family_member', label: 'Family Member', description: 'View access to monitor loved ones' },
  { value: 'nurse', label: 'Nurse', description: 'Clinical access' },
  { value: 'physician', label: 'Physician', description: 'Medical management access' },
  { value: 'pa_admin', label: 'PA Admin', description: 'Administrative assistant level' },
  { value: 'org_admin', label: 'Org Admin', description: 'Organization administrator' },
  { value: 'super_user', label: 'Super User', description: 'Full system access' },
];

const roleColorMap: Record<UserRole, string> = {
  super_user: 'bg-red-100 text-red-800 border-red-200',
  superuser: 'bg-red-100 text-red-800 border-red-200',
  org_admin: 'bg-purple-100 text-purple-800 border-purple-200',
  physician: 'bg-blue-100 text-blue-800 border-blue-200',
  nurse: 'bg-green-100 text-green-800 border-green-200',
  pa_admin: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  medical_provider: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  patient: 'bg-gray-100 text-gray-800 border-gray-200',
  senior: 'bg-orange-100 text-orange-800 border-orange-200',
  family_member: 'bg-teal-100 text-teal-800 border-teal-200',
  ml_researcher: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  trial_user: 'bg-pink-100 text-pink-800 border-pink-200',
};

export const RoleAssignmentInterface: React.FC = () => {
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserWithRole[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const { toast } = useToast();
  const { currentRole, loading: roleLoading } = useCurrentUserRole();

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    const filtered = users.filter(user => {
      const searchLower = searchQuery.toLowerCase();
      return (
        user.email.toLowerCase().includes(searchLower) ||
        user.first_name?.toLowerCase().includes(searchLower) ||
        user.last_name?.toLowerCase().includes(searchLower) ||
        user.role?.toLowerCase().includes(searchLower)
      );
    });
    setFilteredUsers(filtered);
  }, [searchQuery, users]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      // Fetch profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, contact_email, first_name, last_name, organization_id, is_active')
        .order('contact_email');

      if (profilesError) throw profilesError;

      // Fetch organizations
      const { data: organizations, error: orgsError } = await supabase
        .from('organizations')
        .select('id, name');

      if (orgsError) throw orgsError;

      // Create organization lookup map
      const orgMap = new Map(organizations?.map(org => [org.id, org.name]) || []);

      // Fetch user roles
      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Combine profiles with roles and organizations
      const usersWithRoles: UserWithRole[] = profiles.map(profile => {
        const roleData = userRoles?.find(r => r.user_id === profile.id);
        const orgName = profile.organization_id ? orgMap.get(profile.organization_id) : null;
        
        return {
          id: profile.id,
          email: profile.contact_email || '',
          first_name: profile.first_name || '',
          last_name: profile.last_name || '',
          role: roleData?.role as UserRole,
          organization_name: orgName || 'No Organization',
          is_active: profile.is_active ?? true,
        };
      });

      setUsers(usersWithRoles);
      setFilteredUsers(usersWithRoles);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: 'Error',
        description: 'Failed to load users',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const updateUserRole = async (userId: string, newRole: UserRole) => {
    try {
      setUpdatingUserId(userId);

      // Check role hierarchy - prevent assigning higher-privileged roles
      if (currentRole && !canAssignRole(currentRole, newRole)) {
        toast({
          title: 'Insufficient Privileges',
          description: getRoleAssignmentDenialReason(currentRole, newRole),
          variant: 'destructive'
        });
        return;
      }

      // Check if user already has a role
      // SECURITY: Check if target user is protected before allowing role update
      const { data: isProtected, error: protectedCheckError } = await supabase
        .rpc('is_user_protected', { p_user_id: userId });

      if (protectedCheckError) {
        console.error('Error checking protected status:', protectedCheckError);
        throw new Error('Failed to verify user protection status');
      }

      if (isProtected) {
        toast({
          title: 'Role Update Restricted',
          description: 'Cannot modify roles for protected users. This user is system-protected.',
          variant: 'destructive'
        });
        return;
      }

      const { data: existingRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle();

      if (existingRole) {
        // Update existing role
        const { error } = await supabase
          .from('user_roles')
          .update({ role: newRole })
          .eq('user_id', userId);

        if (error) throw error;
      } else {
        // Insert new role
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, role: newRole });

        if (error) throw error;
      }

      // Update local state
      setUsers(users.map(u => 
        u.id === userId ? { ...u, role: newRole } : u
      ));

      toast({
        title: 'Role Updated',
        description: `Role successfully updated to ${newRole}`,
      });
    } catch (error) {
      console.error('Error updating role:', error);
      toast({
        title: 'Error',
        description: 'Failed to update user role',
        variant: 'destructive',
      });
    } finally {
      setUpdatingUserId(null);
    }
  };

  // Get available roles for the current user
  const availableRoles = currentRole ? getAssignableRoles(currentRole) : [];
  const filteredRoleOptions = currentRole 
    ? roleOptions.filter(option => availableRoles.includes(option.value))
    : roleOptions;

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Role Assignment
              </CardTitle>
              <CardDescription>
                Assign and manage user roles across your organization
              </CardDescription>
            </div>
            <Badge variant="secondary" className="text-sm">
              {filteredUsers.length} users
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Role Legend */}
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                Available Roles
              </h4>
              {currentRole && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Badge variant="outline" className="flex items-center gap-1">
                        <Info className="h-3 w-3" />
                        Your Role: {currentRole}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>You can only assign roles at or below your privilege level</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {filteredRoleOptions.map(role => (
                <div key={role.value} className="flex items-start gap-2">
                  <Badge variant="outline" className={`${roleColorMap[role.value]} mt-0.5`}>
                    {role.label}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{role.description}</span>
                </div>
              ))}
            </div>
            {currentRole && availableRoles.length < roleOptions.length && (
              <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                <Info className="h-3 w-3" />
                Some roles are hidden based on your privilege level
              </p>
            )}
          </div>

          {/* Users Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">User</TableHead>
                  <TableHead className="font-semibold">Organization</TableHead>
                  <TableHead className="font-semibold">Current Role</TableHead>
                  <TableHead className="font-semibold">Assign Role</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length > 0 ? (
                  filteredUsers.map(user => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <UserCircle className="h-8 w-8 text-muted-foreground" />
                          <div>
                            <div className="font-medium">
                              {user.first_name} {user.last_name}
                            </div>
                            <div className="text-sm text-muted-foreground">{user.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{user.organization_name}</span>
                      </TableCell>
                      <TableCell>
                        {user.role ? (
                          <Badge variant="outline" className={roleColorMap[user.role]}>
                            {roleOptions.find(r => r.value === user.role)?.label || user.role}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-gray-100 text-gray-500">
                            No Role
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={user.role || ''}
                          onValueChange={(value: UserRole) => updateUserRole(user.id, value)}
                          disabled={updatingUserId === user.id || roleLoading}
                        >
                          <SelectTrigger className="w-48">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            {filteredRoleOptions.map(role => (
                              <SelectItem key={role.value} value={role.value}>
                                <div className="flex flex-col">
                                  <span className="font-medium">{role.label}</span>
                                  <span className="text-xs text-muted-foreground">{role.description}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {user.is_active ? (
                          <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-red-100 text-red-800 border-red-200">
                            Inactive
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No users found matching your search
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
