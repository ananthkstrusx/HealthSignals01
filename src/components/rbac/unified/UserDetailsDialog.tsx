import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';
import { Pencil, Save, X, Loader2 } from 'lucide-react';

interface User {
  id: string;
  first_name: string;
  last_name: string;
  contact_email: string;
  role: string;
  created_at: string;
  organization_id: string | null;
}

interface UserDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filterType?: 'all' | 'active' | 'recent';
  onRefresh?: () => void;
}

export const UserDetailsDialog: React.FC<UserDetailsDialogProps> = ({
  open,
  onOpenChange,
  filterType = 'all',
  onRefresh
}) => {
  const { user: currentUser } = useAuth();
  const { isAdmin } = useSecurePermissions(currentUser?.id);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<User>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      fetchUsers();
    }
  }, [open, filterType]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      // SECURITY FIX: Fetch profiles and roles separately
      let query = supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email, created_at, organization_id')
        .order('created_at', { ascending: false });

      if (filterType === 'recent') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        query = query.gte('created_at', sevenDaysAgo.toISOString());
      } else if (filterType === 'active') {
        // Fetch trial users to exclude expired ones
        const { data: trialData } = await supabase
          .from('trial_patient_settings')
          .select('user_id, trial_end_date');
        
        const now = new Date();
        const expiredUserIds = trialData
          ?.filter(t => new Date(t.trial_end_date) <= now)
          .map(t => t.user_id) || [];
        
        if (expiredUserIds.length > 0) {
          query = query.not('id', 'in', `(${expiredUserIds.join(',')})`);
        }
      }

      const { data: profilesData, error } = await query.limit(50);

      if (error) throw error;

      // Fetch roles for all users
      const userIds = (profilesData || []).map(p => p.id);
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds);

      const rolesMap = new Map((rolesData || []).map(r => [r.user_id, r.role]));

      const usersWithRoles = (profilesData || []).map(profile => ({
        ...profile,
        role: rolesMap.get(profile.id) || 'unknown'
      }));

      setUsers(usersWithRoles);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (user: User) => {
    setEditingId(user.id);
    setEditForm({
      first_name: user.first_name,
      last_name: user.last_name,
      contact_email: user.contact_email,
      role: user.role
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = async (userId: string) => {
    try {
      setSaving(true);
      
      // Only update allowed fields
      const updateData: Record<string, any> = {};
      if (editForm.first_name) updateData.first_name = editForm.first_name;
      if (editForm.last_name) updateData.last_name = editForm.last_name;
      if (editForm.contact_email) updateData.contact_email = editForm.contact_email;
      
      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', userId);

      if (error) throw error;

      toast.success('User updated successfully');
      setEditingId(null);
      setEditForm({});
      fetchUsers();
      onRefresh?.();
    } catch (error: any) {
      console.error('Error updating user:', error);
      toast.error('Failed to update user');
    } finally {
      setSaving(false);
    }
  };

  const getDialogTitle = () => {
    switch (filterType) {
      case 'recent':
        return 'Recent Users (Last 7 Days)';
      case 'active':
        return 'Active Users';
      default:
        return 'All Users';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>{getDialogTitle()}</DialogTitle>
          <DialogDescription>
            {isAdmin() ? 'View and edit user details' : 'View user details'}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No users found
            </div>
          ) : (
            <div className="space-y-4">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="border rounded-lg p-4 space-y-3"
                >
                  {editingId === user.id ? (
                    // Edit mode
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor={`first_name_${user.id}`}>First Name</Label>
                          <Input
                            id={`first_name_${user.id}`}
                            value={editForm.first_name || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, first_name: e.target.value })
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor={`last_name_${user.id}`}>Last Name</Label>
                          <Input
                            id={`last_name_${user.id}`}
                            value={editForm.last_name || ''}
                            onChange={(e) =>
                              setEditForm({ ...editForm, last_name: e.target.value })
                            }
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor={`email_${user.id}`}>Email</Label>
                        <Input
                          id={`email_${user.id}`}
                          type="email"
                          value={editForm.contact_email || ''}
                          onChange={(e) =>
                            setEditForm({ ...editForm, contact_email: e.target.value })
                          }
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => saveEdit(user.id)}
                          disabled={saving}
                        >
                          {saving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4 mr-1" />
                          )}
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={cancelEdit}
                          disabled={saving}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    // View mode
                    <>
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-semibold text-lg">
                            {user.first_name} {user.last_name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {user.contact_email}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            Created: {new Date(user.created_at).toLocaleString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{user.role}</Badge>
                          {isAdmin() && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => startEdit(user)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                      {user.organization_id && (
                        <div className="text-xs text-muted-foreground">
                          Org ID: {user.organization_id}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
