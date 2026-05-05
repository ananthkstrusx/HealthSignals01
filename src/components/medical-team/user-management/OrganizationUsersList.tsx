
import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Mail, Shield, UserPlus } from 'lucide-react';
import { MedicalTeamMember } from '@/hooks/useMedicalTeams';
import { OrganizationUser } from './types';

interface OrganizationUsersListProps {
  organizationUsers: OrganizationUser[];
  teamMembers: MedicalTeamMember[];
  onCreateUserClick: () => void;
}

export const OrganizationUsersList: React.FC<OrganizationUsersListProps> = ({
  organizationUsers,
  teamMembers,
  onCreateUserClick,
}) => {
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'medical_provider': return 'bg-blue-100 text-blue-800';
      case 'admin': return 'bg-purple-100 text-purple-800';
      case 'nurse': return 'bg-pink-100 text-pink-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (organizationUsers.length === 0) {
    return (
      <div className="text-center py-8">
        <UserPlus className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-medium mb-2">No users created yet</h3>
        <p className="text-muted-foreground mb-4">
          Create user accounts for your medical team members to give them access to the platform.
        </p>
        <Button onClick={onCreateUserClick}>
          <UserPlus className="h-4 w-4 mr-2" />
          Create First User
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {organizationUsers.map((orgUser) => {
        const teamMember = teamMembers.find(tm => tm.id === orgUser.medical_team_member_id);
        return (
          <div key={orgUser.id} className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-4">
              <Avatar>
                <AvatarImage src={teamMember?.image_url} />
                <AvatarFallback>
                  {teamMember?.name?.split(' ').map((n: string) => n[0]).join('') || 'TM'}
                </AvatarFallback>
              </Avatar>
              
              <div>
                <h4 className="font-medium">{teamMember?.name || 'Unknown Member'}</h4>
                <p className="text-sm text-muted-foreground">
                  {teamMember?.specialty} • {teamMember?.role}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className={getStatusBadgeColor(orgUser.status)}>
                    {orgUser.status}
                  </Badge>
                  <Badge className={getRoleBadgeColor(orgUser.role)}>
                    {orgUser.role}
                  </Badge>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {orgUser.status === 'pending' && (
                <Button size="sm" variant="outline">
                  <Mail className="h-4 w-4 mr-2" />
                  Resend Invitation
                </Button>
              )}
              <Button size="sm" variant="outline">
                <Shield className="h-4 w-4 mr-2" />
                Manage Access
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
