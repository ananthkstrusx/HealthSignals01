
import React, { useEffect, useState } from 'react';
import { AddUserForm } from './user-manager/AddUserForm';
import { CsvImport } from './user-manager/CsvImport';
import { OrganizationUserList } from './user-manager/OrganizationUserList';
import { UserManagementStats } from './user-manager/UserManagementStats';
import { UserManagementFilters } from './user-manager/UserManagementFilters';
import { PasswordResetQueue } from '@/components/admin/PasswordResetQueue';
import { useUsers } from './user-manager/useUsers';
import { useUserFilters } from './user-manager/useUserFilters';
import { Button } from '@/components/ui/button';
import { RefreshCw, Users, Plus, KeyRound, Upload } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';

type SectionId = 'users' | 'add-user' | 'password-resets' | 'bulk-import';

const sections: { id: SectionId; label: string; icon: React.ElementType; getBadge?: (count: number) => React.ReactNode }[] = [
  { id: 'users', label: 'Manage Users', icon: Users },
  { id: 'add-user', label: 'Add User', icon: Plus },
  { id: 'password-resets', label: 'Password Resets', icon: KeyRound, getBadge: (count) => count > 0 ? <Badge variant="destructive" className="ml-1">{count}</Badge> : null },
  { id: 'bulk-import', label: 'Bulk Import', icon: Upload },
];

export const UserManager: React.FC = () => {
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<SectionId>('users');
  const [pendingResetCount, setPendingResetCount] = useState(0);
  const [selectedPasswordResetUser, setSelectedPasswordResetUser] = useState<{userId: string, email: string} | null>(null);
  
  const {
    users,
    organizations,
    loading,
    isUpdatingRole,
    isUpdatingStatus,
    targetSuperUserEmail,
    protectedSuperUsers,
    fetchUsers,
    updateUserRole,
    toggleUserActive
  } = useUsers();

  const {
    searchQuery,
    selectedRole,
    selectedOrganization,
    selectedStatus,
    filteredUsers,
    setSearchQuery,
    setSelectedRole,
    setSelectedOrganization,
    setSelectedStatus,
    clearFilters
  } = useUserFilters(users);

  const usersByOrganization = filteredUsers.reduce((groups, user) => {
    const orgId = user.organization_id || 'none';
    if (!groups[orgId]) {
      groups[orgId] = [];
    }
    groups[orgId].push(user);
    return groups;
  }, {} as Record<string, typeof users>);

  const handleManualRefresh = async () => {
    toast({ title: 'Refreshing Users', description: 'Updating user list...' });
    await fetchUsers();
  };

  const handleUserCreated = async () => {
    toast({ title: 'User Created', description: 'New user has been successfully created. Refreshing the list...' });
    setTimeout(async () => {
      await fetchUsers();
      setActiveSection('users');
    }, 1500);
  };

  useEffect(() => {
    const fetchPendingCount = async () => {
      try {
        const { data, error } = await supabase
          .from('password_reset_requests')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending');
        if (!error && data) {
          setPendingResetCount((data as any).length || 0);
        }
      } catch (error) {
        console.error('Error fetching pending reset count:', error);
      }
    };

    fetchPendingCount();
    const channel = supabase
      .channel('password_reset_requests_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'password_reset_requests' }, () => fetchPendingCount())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Users className="h-8 w-8 text-[#0B2347]" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600">Manage users across all organizations ({users.length} total users)</p>
          </div>
        </div>
        <Button onClick={handleManualRefresh} variant="outline" size="sm" disabled={loading} className="flex items-center gap-2">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <UserManagementStats users={users} organizations={organizations} />

      {/* UA Tile Navigation */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {sections.map((section) => {
          const isActive = activeSection === section.id;
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-sm font-medium transition-all min-h-[44px] ${
                isActive
                  ? 'bg-[#0B2347] text-white border border-[#0B2347] shadow-md'
                  : 'bg-white text-gray-900 border border-gray-200 hover:border-[#0B2347]/30'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-gray-700'}`} />
              <span>{section.label}</span>
              {section.id === 'users' && <span className="text-xs opacity-70">({filteredUsers.length})</span>}
              {section.getBadge?.(pendingResetCount)}
            </button>
          );
        })}
      </div>

      {/* Active Section Content */}
      <div>
        {activeSection === 'users' && (
          <div className="space-y-6">
            <UserManagementFilters
              searchQuery={searchQuery}
              selectedRole={selectedRole}
              selectedOrganization={selectedOrganization}
              selectedStatus={selectedStatus}
              organizations={organizations}
              onSearchChange={setSearchQuery}
              onRoleChange={setSelectedRole}
              onOrganizationChange={setSelectedOrganization}
              onStatusChange={setSelectedStatus}
              onClearFilters={clearFilters}
            />
            <OrganizationUserList
              organizations={organizations}
              usersByOrganization={usersByOrganization}
              targetSuperUserEmail={targetSuperUserEmail}
              protectedSuperUsers={protectedSuperUsers}
              isUpdatingRole={isUpdatingRole}
              isUpdatingStatus={isUpdatingStatus}
              onUpdateUserRole={updateUserRole}
              onToggleUserActive={toggleUserActive}
              onUserUpdated={fetchUsers}
            />
          </div>
        )}
        {activeSection === 'add-user' && (
          <AddUserForm organizations={organizations} onUserCreated={handleUserCreated} />
        )}
        {activeSection === 'password-resets' && (
          <PasswordResetQueue
            onPasswordReset={(userId, email) => {
              setSelectedPasswordResetUser({ userId, email });
              setActiveSection('users');
            }}
          />
        )}
        {activeSection === 'bulk-import' && (
          <CsvImport onUsersImported={handleUserCreated} />
        )}
      </div>
    </div>
  );
};
