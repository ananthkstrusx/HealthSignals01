import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ArrowRightLeft, Users, Loader2 } from 'lucide-react';
import { useTenantUsers } from './useTenantUsers';

interface Organization {
  id: string;
  name: string;
}

interface TenantUserManagerProps {
  organizations: Organization[];
  onTransferComplete?: () => void;
}

const ROLE_OPTIONS = [
  { value: 'all', label: 'All Roles' },
  { value: 'patient', label: 'Patient' },
  { value: 'physician', label: 'Physician' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'pa_admin', label: 'PA Admin' },
  { value: 'org_admin', label: 'Org Admin' },
  { value: 'super_user', label: 'Super User' },
  { value: 'senior', label: 'Senior' },
  { value: 'family_member', label: 'Family Member' },
];

export const TenantUserManager: React.FC<TenantUserManagerProps> = ({
  organizations,
  onTransferComplete,
}) => {
  const { users, isLoading, transferring, transferUsers } = useTenantUsers();
  const [sourceTenant, setSourceTenant] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [targetTenant, setTargetTenant] = useState<string>('');
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      if (sourceTenant === 'unassigned') {
        if (u.organization_id !== null) return false;
      } else if (sourceTenant !== 'all') {
        if (u.organization_id !== sourceTenant) return false;
      }
      if (roleFilter !== 'all') {
        if (!u.roles.includes(roleFilter)) return false;
      }
      return true;
    });
  }, [users, sourceTenant, roleFilter]);

  const toggleUser = (userId: string) => {
    setSelectedUsers(prev => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedUsers.size === filteredUsers.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(filteredUsers.map(u => u.id)));
    }
  };

  const handleTransfer = async () => {
    const targetOrgId = targetTenant === 'unassigned' ? null : targetTenant;
    const success = await transferUsers(Array.from(selectedUsers), targetOrgId);
    if (success) {
      setSelectedUsers(new Set());
      setConfirmOpen(false);
      onTransferComplete?.();
    }
  };

  const targetOrgName = targetTenant === 'unassigned'
    ? 'Unassigned'
    : organizations.find(o => o.id === targetTenant)?.name || '';

  const displayName = (u: typeof users[0]) => {
    const name = [u.first_name, u.last_name].filter(Boolean).join(' ');
    return name || u.contact_email || u.id.slice(0, 8);
  };

  return (
    <Card>
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="text-base sm:text-lg flex items-center gap-2">
          <ArrowRightLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          Tenant User Management
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Assign users to tenants or transfer between organizations
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Source Tenant</label>
            <Select value={sourceTenant} onValueChange={v => { setSourceTenant(v); setSelectedUsers(new Set()); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tenants</SelectItem>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {organizations.map(o => (
                  <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Filter by Role</label>
            <Select value={roleFilter} onValueChange={v => { setRoleFilter(v); setSelectedUsers(new Set()); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map(r => (
                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* User list */}
        <div className="border rounded-md max-h-[360px] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading users…
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">No users match the current filters</div>
          ) : (
            <>
              {/* Select all header */}
              <div className="flex items-center gap-3 px-4 py-2 border-b bg-muted/50 sticky top-0">
                <Checkbox
                  checked={selectedUsers.size === filteredUsers.length && filteredUsers.length > 0}
                  onCheckedChange={toggleAll}
                />
                <span className="text-xs font-medium text-muted-foreground">
                  {selectedUsers.size > 0 ? `${selectedUsers.size} selected` : `${filteredUsers.length} users`}
                </span>
              </div>
              {filteredUsers.map(u => (
                <div
                  key={u.id}
                  className="flex items-center gap-3 px-4 py-2.5 border-b last:border-b-0 hover:bg-muted/30 transition-colors"
                >
                  <Checkbox
                    checked={selectedUsers.has(u.id)}
                    onCheckedChange={() => toggleUser(u.id)}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{displayName(u)}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {u.contact_email || 'No email'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {u.roles.slice(0, 2).map(r => (
                      <Badge key={r} variant="outline" className="text-[10px] px-1.5 py-0">
                        {r}
                      </Badge>
                    ))}
                    {u.roles.length > 2 && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        +{u.roles.length - 2}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap hidden sm:inline">
                    {u.organization_name || 'Unassigned'}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Target + action */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 pt-2">
          <div className="flex-1">
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Target Tenant</label>
            <Select value={targetTenant} onValueChange={setTargetTenant}>
              <SelectTrigger>
                <SelectValue placeholder="Select target tenant…" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned (remove from tenant)</SelectItem>
                {organizations.map(o => (
                  <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            disabled={selectedUsers.size === 0 || !targetTenant || transferring}
            onClick={() => setConfirmOpen(true)}
            className="sm:w-auto"
          >
            {transferring ? (
              <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Transferring…</>
            ) : (
              <><ArrowRightLeft className="h-4 w-4 mr-2" /> Assign / Transfer</>
            )}
          </Button>
        </div>

        {/* Confirmation dialog */}
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm User Transfer</AlertDialogTitle>
              <AlertDialogDescription>
                You are about to move <strong>{selectedUsers.size}</strong> user(s) to{' '}
                <strong>{targetOrgName}</strong>. This will update their organization assignment immediately.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={transferring}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleTransfer} disabled={transferring}>
                {transferring ? 'Transferring…' : 'Confirm Transfer'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
};
