
import React, { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserRole } from '@/types/user';
import { CreateOrganizationDialog } from './CreateOrganizationDialog';
import { Plus } from 'lucide-react';

interface Organization {
  id: string;
  name: string;
}

interface RoleOrganizationFieldsProps {
  role: UserRole;
  organizationId: string;
  organizations: Organization[];
  onRoleChange: (role: UserRole) => void;
  onOrganizationChange: (orgId: string) => void;
  onOrganizationCreated?: (orgId: string, orgName: string) => void;
}

const availableRoles: { value: UserRole; label: string }[] = [
  { value: 'patient', label: 'Patient' },
  { value: 'senior', label: 'Senior' },
  { value: 'family_member', label: 'Family Member' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'physician', label: 'Physician' },
  { value: 'pa_admin', label: 'PA Admin' },
  { value: 'org_admin', label: 'Organization Admin' },
  { value: 'super_user', label: 'Super User' },
];

export const RoleOrganizationFields: React.FC<RoleOrganizationFieldsProps> = ({
  role,
  organizationId,
  organizations,
  onRoleChange,
  onOrganizationChange,
  onOrganizationCreated
}) => {
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const handleOrganizationChange = (value: string) => {
    if (value === 'create-new') {
      setShowCreateDialog(true);
    } else {
      onOrganizationChange(value === 'none' ? '' : value);
    }
  };

  const handleOrganizationCreated = (orgId: string, orgName: string) => {
    onOrganizationChange(orgId);
    if (onOrganizationCreated) {
      onOrganizationCreated(orgId, orgName);
    }
  };

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <Select
          value={role}
          onValueChange={(value: UserRole) => onRoleChange(value)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {availableRoles.map((roleOption) => (
              <SelectItem key={roleOption.value} value={roleOption.value}>
                {roleOption.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="organization">Organization</Label>
        <Select
          value={organizationId || 'none'}
          onValueChange={handleOrganizationChange}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select organization" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No Organization</SelectItem>
            <SelectItem value="create-new" className="text-primary font-medium">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Create New Organization
              </div>
            </SelectItem>
            {organizations
              .filter((org) => org.id && org.id.trim() !== '')
              .map((org) => (
                <SelectItem key={org.id} value={org.id}>
                  {org.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      <CreateOrganizationDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onOrganizationCreated={handleOrganizationCreated}
      />
    </>
  );
};
