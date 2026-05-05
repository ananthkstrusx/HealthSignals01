
import React, { useCallback } from 'react';
import { useUserData } from './hooks/useUserData';
import { useUserOperations } from './hooks/useUserOperations';
import { useRealtimeSubscriptions } from './hooks/useRealtimeSubscriptions';

export const useUsers = () => {
  const {
    users,
    organizations,
    loading,
    fetchUsers,
    fetchOrganizations
  } = useUserData();

  const {
    isUpdatingRole,
    isUpdatingStatus,
    targetSuperUserEmail,
    protectedSuperUsers,
    currentRole,
    updateUserRole,
    toggleUserActive
  } = useUserOperations(fetchUsers);

  // Set up realtime subscriptions
  useRealtimeSubscriptions(fetchUsers);

  // Initialize data fetch
  React.useEffect(() => {
    fetchUsers();
    fetchOrganizations();
  }, [fetchUsers, fetchOrganizations]);

  return {
    users,
    organizations,
    loading,
    isUpdatingRole,
    isUpdatingStatus,
    targetSuperUserEmail,
    protectedSuperUsers,
    currentRole,
    fetchUsers,
    fetchOrganizations,
    updateUserRole,
    toggleUserActive
  };
};
