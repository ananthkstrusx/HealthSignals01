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
import { Calendar, Loader2, Save, X, Pencil } from 'lucide-react';

interface TrialUser {
  user_id: string;
  trial_end_date: string;
  first_name: string;
  last_name: string;
  contact_email: string;
  role: string;
}

interface TrialUsersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filterType?: 'active' | 'expired';
  onRefresh?: () => void;
}

export const TrialUsersDialog: React.FC<TrialUsersDialogProps> = ({
  open,
  onOpenChange,
  filterType = 'active',
  onRefresh
}) => {
  const { user: currentUser } = useAuth();
  const { isAdmin } = useSecurePermissions(currentUser?.id);
  const [trialUsers, setTrialUsers] = useState<TrialUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      fetchTrialUsers();
    }
  }, [open, filterType]);

  const fetchTrialUsers = async () => {
    try {
      setLoading(true);
      // SECURITY FIX: Fetch role from user_roles table instead of profiles.role
      const { data: trialData, error } = await supabase
        .from('trial_patient_settings')
        .select(`
          user_id,
          trial_end_date,
          profiles!inner(
            first_name,
            last_name,
            contact_email
          )
        `);

      if (error) throw error;

      // Fetch roles separately from user_roles table
      const userIds = (trialData || []).map((t: any) => t.user_id);
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds);

      const rolesMap = new Map(
        (rolesData || []).map((r: any) => [r.user_id, r.role])
      );

      const now = new Date();
      const users = (trialData || [])
        .map((t: any) => ({
          user_id: t.user_id,
          trial_end_date: t.trial_end_date,
          first_name: t.profiles.first_name,
          last_name: t.profiles.last_name,
          contact_email: t.profiles.contact_email,
          role: rolesMap.get(t.user_id) || 'unknown',
        }))
        .filter((u: TrialUser) => {
          const isExpired = new Date(u.trial_end_date) <= now;
          return filterType === 'expired' ? isExpired : !isExpired;
        });

      setTrialUsers(users);
    } catch (error: any) {
      console.error('Error fetching trial users:', error);
      toast.error('Failed to load trial users');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (userId: string, currentDate: string) => {
    setEditingId(userId);
    setEditDate(currentDate.split('T')[0]); // Format for date input
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDate('');
  };

  const saveEdit = async (userId: string) => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from('trial_patient_settings')
        .update({ trial_end_date: editDate })
        .eq('user_id', userId);

      if (error) throw error;

      toast.success('Trial date updated successfully');
      setEditingId(null);
      setEditDate('');
      fetchTrialUsers();
      onRefresh?.();
    } catch (error: any) {
      console.error('Error updating trial date:', error);
      toast.error('Failed to update trial date');
    } finally {
      setSaving(false);
    }
  };

  const getDialogTitle = () => {
    return filterType === 'expired' ? 'Expired Trial Users' : 'Active Trial Users';
  };

  const getDaysRemaining = (endDate: string) => {
    const now = new Date();
    const end = new Date(endDate);
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>{getDialogTitle()}</DialogTitle>
          <DialogDescription>
            {isAdmin() ? 'View and manage trial user periods' : 'View trial user details'}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : trialUsers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No {filterType} trial users found
            </div>
          ) : (
            <div className="space-y-4">
              {trialUsers.map((user) => {
                const daysRemaining = getDaysRemaining(user.trial_end_date);
                const isExpired = daysRemaining < 0;

                return (
                  <div
                    key={user.user_id}
                    className={`border rounded-lg p-4 space-y-3 ${
                      isExpired ? 'border-red-200 bg-red-50/50' : 'border-green-200 bg-green-50/50'
                    }`}
                  >
                    {editingId === user.user_id ? (
                      // Edit mode
                      <div className="space-y-3">
                        <div>
                          <Label htmlFor={`trial_date_${user.user_id}`}>Trial End Date</Label>
                          <Input
                            id={`trial_date_${user.user_id}`}
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => saveEdit(user.user_id)}
                            disabled={saving || !editDate}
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
                          <div className="flex-1">
                            <div className="font-semibold text-lg">
                              {user.first_name} {user.last_name}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {user.contact_email}
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                End Date: {new Date(user.trial_end_date).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="mt-1">
                              {isExpired ? (
                                <Badge variant="destructive">
                                  Expired {Math.abs(daysRemaining)} days ago
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-green-100">
                                  {daysRemaining} days remaining
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{user.role}</Badge>
                            {isAdmin() && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => startEdit(user.user_id, user.trial_end_date)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
