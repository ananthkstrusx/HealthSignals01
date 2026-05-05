
import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

interface User {
  id: string;
  email: string;
  role: string;
  fullName: string;
  firstName: string;
  lastName: string;
  displayName: string;
}

interface MedicalTeamSelectorProps {
  medicalTeam: User[];
  selectedUser: string | null;
  onUserSelect: (userId: string) => void;
  loading?: boolean;
}

export const MedicalTeamSelector: React.FC<MedicalTeamSelectorProps> = ({
  medicalTeam,
  selectedUser,
  onUserSelect,
  loading = false
}) => {
  if (loading) {
    return (
      <div className="space-y-2">
        <Label>Select Team Member</Label>
        <div className="text-center py-4">Loading team members...</div>
      </div>
    );
  }

  if (medicalTeam.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-muted-foreground mb-2">
          No medical team members found in your organization.
        </p>
        <p className="text-sm text-muted-foreground">
          Contact your administrator to add medical professionals to your organization.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="medical-team">Select Team Member</Label>
      <Select value={selectedUser || ''} onValueChange={onUserSelect}>
        <SelectTrigger>
          <SelectValue placeholder="Select team member" />
        </SelectTrigger>
        <SelectContent>
          {medicalTeam.map(member => (
            <SelectItem key={member.id} value={member.id}>
              {member.displayName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
