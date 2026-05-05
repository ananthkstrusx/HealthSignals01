
import React from 'react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Search, Filter, X } from 'lucide-react';
import { Organization } from './types';
import { UserRole } from '@/types/user';

interface UserManagementFiltersProps {
  searchQuery: string;
  selectedRole: string;
  selectedOrganization: string;
  selectedStatus: string;
  organizations: Organization[];
  onSearchChange: (value: string) => void;
  onRoleChange: (value: string) => void;
  onOrganizationChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onClearFilters: () => void;
}

const roles = [
  { value: 'all', label: 'All Roles' },
  { value: 'patient', label: 'Patient' },
  { value: 'physician', label: 'Physician' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'pa_admin', label: 'PA Admin' },
  { value: 'org_admin', label: 'Organization Admin' },
  { value: 'super_user', label: 'Super User' },
];

const statuses = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export const UserManagementFilters: React.FC<UserManagementFiltersProps> = ({
  searchQuery,
  selectedRole,
  selectedOrganization,
  selectedStatus,
  organizations,
  onSearchChange,
  onRoleChange,
  onOrganizationChange,
  onStatusChange,
  onClearFilters
}) => {
  const hasActiveFilters = searchQuery || selectedRole !== 'all' || selectedOrganization !== 'all' || selectedStatus !== 'all';

  return (
    <div className="bg-white p-4 rounded-lg border shadow-sm mb-6">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex-1 min-w-64">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        <Select value={selectedRole} onValueChange={onRoleChange}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            {roles.map((role) => (
              <SelectItem key={role.value} value={role.value}>
                {role.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedOrganization} onValueChange={onOrganizationChange}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by organization" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Organizations</SelectItem>
            <SelectItem value="none">No Organization</SelectItem>
            {organizations
              .filter((org) => org.id && org.id.trim() !== '')
              .map((org) => (
                <SelectItem key={org.id} value={org.id}>
                  {org.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>

        <Select value={selectedStatus} onValueChange={onStatusChange}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            {statuses.map((status) => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button
            variant="outline"
            size="sm"
            onClick={onClearFilters}
            className="flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
};
