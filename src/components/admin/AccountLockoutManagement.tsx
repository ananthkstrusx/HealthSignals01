import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Lock, Unlock, Search, AlertTriangle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { secureLog } from '@/utils/secureLogger';

interface LockedAccount {
  id: string;
  email: string;
  user_id: string | null;
  locked_at: string;
  locked_reason: string;
  failed_attempts_count: number;
  is_active: boolean;
  unlock_token: string | null;
  unlock_token_expires_at: string | null;
}

export default function AccountLockoutManagement() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [lockedAccounts, setLockedAccounts] = useState<LockedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchEmail, setSearchEmail] = useState('');
  const [unlockingEmail, setUnlockingEmail] = useState<string | null>(null);

  useEffect(() => {
    fetchLockedAccounts();
  }, []);

  const fetchLockedAccounts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('account_lockouts')
        .select('*')
        .eq('is_active', true)
        .order('locked_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setLockedAccounts(data || []);
    } catch (error) {
      secureLog.error('Error fetching locked accounts', error);
      toast({
        title: 'Error',
        description: 'Failed to load locked accounts',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async (email: string) => {
    if (!user?.id) {
      toast({
        title: 'Error',
        description: 'You must be logged in to unlock accounts',
        variant: 'destructive',
      });
      return;
    }

    setUnlockingEmail(email);
    try {
      const { data, error } = await supabase.rpc('admin_unlock_account', {
        p_email: email,
        p_admin_user_id: user.id,
      });

      if (error) throw error;

      if (data === true) {
        toast({
          title: 'Success',
          description: `Account ${email} has been unlocked`,
        });
        fetchLockedAccounts(); // Refresh the list
      } else {
        toast({
          title: 'Not Found',
          description: `No active lockout found for ${email}`,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      secureLog.error('Error unlocking account', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to unlock account',
        variant: 'destructive',
      });
    } finally {
      setUnlockingEmail(null);
    }
  };

  const filteredAccounts = lockedAccounts.filter((account) =>
    account.email.toLowerCase().includes(searchEmail.toLowerCase())
  );

  const isTokenExpired = (expiresAt: string | null) => {
    if (!expiresAt) return true;
    return new Date(expiresAt) < new Date();
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Account Lockout Management
            </CardTitle>
            <CardDescription>
              Manage locked accounts and unlock users who have been blocked due to failed login attempts
            </CardDescription>
          </div>
          <Button onClick={fetchLockedAccounts} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Accounts are automatically locked after 10 failed login attempts within 1 hour.
            Users receive an email with an unlock link that expires in 24 hours.
          </AlertDescription>
        </Alert>

        <div className="flex gap-2">
          <div className="flex-1">
            <Label htmlFor="search-email">Search by Email</Label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="search-email"
                placeholder="user@example.com"
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-8">Loading locked accounts...</div>
        ) : filteredAccounts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            {searchEmail ? 'No matching locked accounts found' : 'No locked accounts'}
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Locked At</TableHead>
                  <TableHead>Failed Attempts</TableHead>
                  <TableHead>Token Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAccounts.map((account) => (
                  <TableRow key={account.id}>
                    <TableCell className="font-mono text-sm">{account.email}</TableCell>
                    <TableCell>{format(new Date(account.locked_at), 'MMM dd, yyyy HH:mm')}</TableCell>
                    <TableCell>
                      <Badge variant="destructive">{account.failed_attempts_count}</Badge>
                    </TableCell>
                    <TableCell>
                      {account.unlock_token ? (
                        <Badge variant={isTokenExpired(account.unlock_token_expires_at) ? 'secondary' : 'default'}>
                          {isTokenExpired(account.unlock_token_expires_at) ? 'Expired' : 'Valid'}
                        </Badge>
                      ) : (
                        <Badge variant="outline">No Token</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        onClick={() => handleUnlock(account.email)}
                        disabled={unlockingEmail === account.email}
                      >
                        {unlockingEmail === account.email ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Unlocking...
                          </>
                        ) : (
                          <>
                            <Unlock className="h-4 w-4 mr-2" />
                            Unlock
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="text-xs text-muted-foreground space-y-1">
          <p>• Locked accounts automatically expire after 7 days</p>
          <p>• Email unlock tokens expire after 24 hours</p>
          <p>• All unlock actions are logged in the security audit log</p>
        </div>
      </CardContent>
    </Card>
  );
}
