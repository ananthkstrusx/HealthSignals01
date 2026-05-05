
import { useState, useMemo } from 'react';
import { UserData } from './types';

export const useUserFilters = (users: UserData[]) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedOrganization, setSelectedOrganization] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const filteredUsers = useMemo(() => {
    console.log('Filtering users:', {
      totalUsers: users.length,
      searchQuery,
      selectedRole,
      selectedOrganization,
      selectedStatus
    });

    return users.filter(user => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const fullName = `${user.first_name || ''} ${user.last_name || ''}`.toLowerCase();
        const email = (user.email || '').toLowerCase();
        
        if (!fullName.includes(query) && !email.includes(query)) {
          return false;
        }
      }

      // Role filter
      if (selectedRole !== 'all' && user.role !== selectedRole) {
        return false;
      }

      // Organization filter
      if (selectedOrganization !== 'all') {
        if (selectedOrganization === 'none' && user.organization_id) {
          return false;
        }
        if (selectedOrganization !== 'none' && user.organization_id !== selectedOrganization) {
          return false;
        }
      }

      // Status filter
      if (selectedStatus !== 'all') {
        if (selectedStatus === 'active' && !user.is_active) {
          return false;
        }
        if (selectedStatus === 'inactive' && user.is_active) {
          return false;
        }
      }

      return true;
    });
  }, [users, searchQuery, selectedRole, selectedOrganization, selectedStatus]);

  console.log('Filtered result:', {
    filteredCount: filteredUsers.length,
    users: filteredUsers.map(u => ({ email: u.email, role: u.role, org: u.organization_id }))
  });

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedRole('all');
    setSelectedOrganization('all');
    setSelectedStatus('all');
  };

  return {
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
  };
};
