import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserPlus, User } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { UserRole } from '@/types/roles';

interface OrganizationUser {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: UserRole;
  avatar_url?: string;
}

export const SeniorManagementDialog: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [carePlanType, setCarePlanType] = useState<'preventive' | 'chronic' | 'transitional'>('preventive');
  const [relationshipType, setRelationshipType] = useState('professional');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<OrganizationUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchOrganizationUsers();
    }
  }, [open, user]);

  const fetchOrganizationUsers = async () => {
    if (!user) return;

    try {
      setLoadingUsers(true);

      // Get all organizations the current user belongs to
      const { data: userOrgs, error: userOrgsError } = await supabase
        .from('user_organizations')
        .select('organization_id')
        .eq('user_id', user.id);

      if (userOrgsError) throw userOrgsError;
      
      if (!userOrgs || userOrgs.length === 0) {
        toast({
          title: 'No Organizations',
          description: 'You must be assigned to at least one organization first.',
          variant: 'destructive',
        });
        return;
      }

      const organizationIds = userOrgs.map(org => org.organization_id);

      // Fetch all users from any of these organizations
      const { data: orgUsers, error: orgUsersError } = await supabase
        .from('user_organizations')
        .select('user_id')
        .in('organization_id', organizationIds);

      if (orgUsersError) throw orgUsersError;

      // Get unique user IDs
      const userIds = [...new Set(orgUsers?.map(ou => ou.user_id) || [])];

      // Fetch profiles for these users
      const { data: profiles, error: usersError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email, avatar_url')
        .in('id', userIds);

      if (usersError) throw usersError;

      // Fetch roles for these users
      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds)
        .in('role', ['physician', 'nurse', 'patient', 'senior', 'family_member']);

      if (rolesError) throw rolesError;

      // Combine profiles with their roles
      const usersWithRoles: OrganizationUser[] = (profiles || [])
        .map(profile => {
          const userRole = userRoles?.find(r => r.user_id === profile.id);
          if (!userRole || !profile.id) return null;

          return {
            id: profile.id,
            first_name: profile.first_name || '',
            last_name: profile.last_name || '',
            email: profile.contact_email || '',
            role: userRole.role as UserRole,
            avatar_url: profile.avatar_url || undefined,
          } as OrganizationUser;
        })
        .filter((u) => u !== null && u.id) as OrganizationUser[];

      setUsers(usersWithRoles);
    } catch (err: any) {
      console.error('Error fetching users:', err);
      toast({
        title: 'Error',
        description: 'Failed to load organization users',
        variant: 'destructive',
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedUserId) return;

    setLoading(true);

    try {
      const selectedUser = users.find(u => u.id === selectedUserId);
      if (!selectedUser) throw new Error('User not found');

      // Get user's date of birth and other details from profiles
      const { data: userProfile, error: profileError } = await supabase
        .from('profiles')
        .select('date_of_birth, contact_phone, address, gender')
        .eq('id', selectedUserId)
        .single();

      if (profileError) throw profileError;

      const token = crypto.randomUUID();
      const { error } = await supabase.from('senior_consent_management').insert([
        {
          caregiver_id: user.id,
          consent_status: 'approved', // Auto-approve for registered users
          access_level: 'standard',
          data_categories: ['demographics', 'vitals', 'appointments', 'medications'],
          notes,
          consent_channel: 'app',
          consent_token: token,
          senior_name: `${selectedUser.first_name} ${selectedUser.last_name}`.trim(),
          senior_contact_email: selectedUser.email,
          senior_contact_phone: userProfile?.contact_phone || null,
          date_of_birth: userProfile?.date_of_birth || null,
          gender: userProfile?.gender || null,
          address: userProfile?.address || null,
          care_plan_type: carePlanType,
          assigned_doctor_id: user.id,
          senior_id: selectedUserId,
          relationship_type: relationshipType,
        } as any,
      ]);

      if (error) throw error;

      toast({
        title: 'Patient assigned',
        description: `${selectedUser.first_name} ${selectedUser.last_name} has been assigned to your care.`,
      });

      setOpen(false);
      setSelectedUserId('');
      setCarePlanType('preventive');
      setRelationshipType('professional');
      setNotes('');
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'physician':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'nurse':
        return 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200';
      case 'patient':
      case 'senior':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'family_member':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const formatRole = (role: string) => {
    return role.replace('_', ' ').split(' ').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const selectedUser = users.find(u => u.id === selectedUserId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <UserPlus className="h-4 w-4" />
          Add Senior
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Assign Patient to Care</DialogTitle>
          <DialogDescription>
            Select a registered user from your organization to assign to your care.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="space-y-4 overflow-y-auto pr-2 flex-1" style={{ maxHeight: 'calc(90vh - 180px)' }}>
            <div className="space-y-2">
              <Label htmlFor="user">Select Patient *</Label>
              {loadingUsers ? (
                <div className="text-sm text-muted-foreground py-4">Loading users...</div>
              ) : users.length === 0 ? (
                <div className="text-sm text-muted-foreground py-4 border rounded-md p-4 text-center">
                  <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No eligible users found in your organization.</p>
                  <p className="text-xs mt-1">Users must have roles: Physician, Nurse, Patient, Senior, or Family Member</p>
                </div>
              ) : (
                <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                  <SelectTrigger id="user">
                    <SelectValue placeholder="Select a user" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        <div className="flex items-center gap-2">
                          <span>{u.first_name} {u.last_name}</span>
                          <Badge className={`${getRoleBadgeColor(u.role)} text-xs`}>
                            {formatRole(u.role)}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {selectedUser && (
              <div className="border rounded-lg p-4 bg-accent/50">
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={selectedUser.avatar_url} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900 dark:to-indigo-900">
                      <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h4 className="font-semibold">
                      {selectedUser.first_name} {selectedUser.last_name}
                    </h4>
                    <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                    <Badge className={`${getRoleBadgeColor(selectedUser.role)} text-xs mt-1`}>
                      {formatRole(selectedUser.role)}
                    </Badge>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="care_plan">Care Plan Type *</Label>
              <Select value={carePlanType} onValueChange={(v: 'preventive' | 'chronic' | 'transitional') => setCarePlanType(v)}>
                <SelectTrigger id="care_plan">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="preventive">Preventive Care</SelectItem>
                  <SelectItem value="chronic">Chronic Disease Management</SelectItem>
                  <SelectItem value="transitional">Transitional Care</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="relationship">Relationship Type *</Label>
              <Select value={relationshipType} onValueChange={setRelationshipType}>
                <SelectTrigger id="relationship">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="professional">Professional Caregiver</SelectItem>
                  <SelectItem value="family">Family Member</SelectItem>
                  <SelectItem value="volunteer">Volunteer</SelectItem>
                  <SelectItem value="friend">Friend</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea 
                id="notes" 
                placeholder="Additional care notes or special instructions..." 
                value={notes} 
                onChange={(e) => setNotes(e.target.value)} 
                rows={3}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t mt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !selectedUserId}>
              {loading ? 'Assigning...' : 'Assign to Care'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
