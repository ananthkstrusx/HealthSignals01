import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  Clock, 
  Users, 
  AlertTriangle, 
  CheckCircle, 
  UserPlus, 
  Calendar,
  RefreshCw,
  Shield,
  X
} from 'lucide-react';
import { format, differenceInDays, isPast } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface TrialUser {
  user_id: string;
  trial_end_date: string;
  trial_start_date: string;
  extension_count: number;
  max_extensions: number;
  trial_duration_days: number;
  notes: string | null;
  profile: {
    first_name: string;
    last_name: string;
    contact_email: string;
    role: string;
  };
}

export const TrialUserDashboard: React.FC = () => {
  const [trialUsers, setTrialUsers] = useState<TrialUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [extendDialogOpen, setExtendDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<TrialUser | null>(null);
  const [extensionDays, setExtensionDays] = useState('30');
  const [extendLoading, setExtendLoading] = useState(false);

  const fetchTrialUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('trial_patient_settings')
        .select(`
          user_id,
          trial_end_date,
          trial_start_date,
          extension_count,
          max_extensions,
          trial_duration_days,
          notes,
          profile:profiles!user_id (
            first_name,
            last_name,
            contact_email,
            role
          )
        `)
        .order('trial_end_date', { ascending: true });

      if (error) throw error;
      
      setTrialUsers(data as unknown as TrialUser[]);
    } catch (error: any) {
      console.error('Error fetching trial users:', error);
      toast.error('Failed to load trial users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrialUsers();
  }, []);

  const getStatusBadge = (endDate: string) => {
    const daysRemaining = differenceInDays(new Date(endDate), new Date());
    const isExpired = isPast(new Date(endDate));

    if (isExpired) {
      return <Badge variant="destructive">Expired</Badge>;
    } else if (daysRemaining <= 7) {
      return <Badge variant="default" className="bg-yellow-500">Expiring Soon</Badge>;
    } else {
      return <Badge variant="secondary">Active</Badge>;
    }
  };

  const getDaysRemaining = (endDate: string) => {
    const days = differenceInDays(new Date(endDate), new Date());
    if (days < 0) return 'Expired';
    if (days === 0) return 'Today';
    return `${days} days`;
  };

  const handleExtendTrial = async () => {
    if (!selectedUser) return;

    const days = parseInt(extensionDays);
    if (isNaN(days) || days <= 0) {
      toast.error('Please enter a valid number of days');
      return;
    }

    setExtendLoading(true);
    try {
      const { error } = await supabase.rpc('extend_trial_period', {
        p_user_id: selectedUser.user_id,
        p_extension_days: days
      });

      if (error) throw error;

      toast.success(`Trial extended by ${days} days`);
      setExtendDialogOpen(false);
      setSelectedUser(null);
      setExtensionDays('30');
      fetchTrialUsers();
    } catch (error: any) {
      console.error('Error extending trial:', error);
      toast.error(error.message || 'Failed to extend trial period');
    } finally {
      setExtendLoading(false);
    }
  };

  const handleConvertToPermanent = async (userId: string) => {
    try {
      // Remove trial settings
      const { error: deleteError } = await supabase
        .from('trial_patient_settings')
        .delete()
        .eq('user_id', userId);

      if (deleteError) throw deleteError;

      // Remove trial permissions
      const { error: permError } = await supabase
        .from('trial_user_permissions')
        .delete()
        .eq('user_id', userId);

      if (permError) throw permError;

      toast.success('User converted to permanent access');
      fetchTrialUsers();
    } catch (error: any) {
      console.error('Error converting user:', error);
      toast.error('Failed to convert user to permanent');
    }
  };

  const activeUsers = trialUsers.filter(u => !isPast(new Date(u.trial_end_date)));
  const expiringUsers = trialUsers.filter(u => {
    const days = differenceInDays(new Date(u.trial_end_date), new Date());
    return days >= 0 && days <= 7;
  });
  const expiredUsers = trialUsers.filter(u => isPast(new Date(u.trial_end_date)));

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Trial Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeUsers.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Expiring Soon</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{expiringUsers.length}</div>
            <p className="text-xs text-muted-foreground">Within 7 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Expired</CardTitle>
            <X className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{expiredUsers.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Expiring Soon Alert */}
      {expiringUsers.length > 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {expiringUsers.length} trial user{expiringUsers.length > 1 ? 's' : ''} expiring within the next 7 days
          </AlertDescription>
        </Alert>
      )}

      {/* Trial Users Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Trial User Management
          </CardTitle>
          <CardDescription>
            View and manage users with time-limited access
          </CardDescription>
        </CardHeader>
        <CardContent>
          {trialUsers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No trial users found</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Days Remaining</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead>Extensions</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trialUsers.map((user) => (
                    <TableRow key={user.user_id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {user.profile.first_name} {user.profile.last_name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {user.profile.contact_email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{user.profile.role}</Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(user.trial_end_date)}</TableCell>
                      <TableCell>
                        <span className={isPast(new Date(user.trial_end_date)) ? 'text-destructive' : ''}>
                          {getDaysRemaining(user.trial_end_date)}
                        </span>
                      </TableCell>
                      <TableCell>
                        {format(new Date(user.trial_end_date), 'MMM dd, yyyy')}
                      </TableCell>
                      <TableCell>
                        {user.extension_count} / {user.max_extensions}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedUser(user);
                            setExtendDialogOpen(true);
                          }}
                          disabled={user.extension_count >= user.max_extensions}
                        >
                          <Calendar className="h-3 w-3 mr-1" />
                          Extend
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleConvertToPermanent(user.user_id)}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Convert
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Extend Trial Dialog */}
      <Dialog open={extendDialogOpen} onOpenChange={setExtendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Extend Trial Period</DialogTitle>
            <DialogDescription>
              Add additional days to the trial period for {selectedUser?.profile.first_name} {selectedUser?.profile.last_name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="extension-days">Extension Days</Label>
              <Input
                id="extension-days"
                type="number"
                value={extensionDays}
                onChange={(e) => setExtensionDays(e.target.value)}
                placeholder="30"
                min="1"
              />
              <p className="text-sm text-muted-foreground">
                Current extensions: {selectedUser?.extension_count} / {selectedUser?.max_extensions}
              </p>
            </div>

            {selectedUser && (
              <Alert>
                <Calendar className="h-4 w-4" />
                <AlertDescription>
                  New expiration date will be approximately{' '}
                  {format(
                    new Date(new Date(selectedUser.trial_end_date).getTime() + parseInt(extensionDays || '0') * 24 * 60 * 60 * 1000),
                    'MMM dd, yyyy'
                  )}
                </AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setExtendDialogOpen(false)} disabled={extendLoading}>
              Cancel
            </Button>
            <Button onClick={handleExtendTrial} disabled={extendLoading}>
              {extendLoading ? 'Extending...' : 'Extend Trial'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
