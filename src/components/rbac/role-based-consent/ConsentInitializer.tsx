
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Zap, User, CheckCircle2 } from 'lucide-react';
import { ApplicationPage, RoleBasedDefault } from '@/hooks/useRoleBasedConsents';

interface ConsentInitializerProps {
  teams: any[];
  roleDefaults: RoleBasedDefault[];
  applicationPages: ApplicationPage[];
  getRoleDefault: (role: string, pageKey: string) => boolean;
  onInitializeConsent: (patientId: string, teamMemberId: string) => void;
  userId: string;
}

export const ConsentInitializer: React.FC<ConsentInitializerProps> = ({
  teams,
  roleDefaults,
  applicationPages,
  getRoleDefault,
  onInitializeConsent,
  userId,
}) => {
  const [selectedTeamMember, setSelectedTeamMember] = useState<string>('');

  const handleInitialize = () => {
    if (!selectedTeamMember || !userId) return;
    onInitializeConsent(userId, selectedTeamMember);
    setSelectedTeamMember('');
  };

  const getSelectedTeamMember = () => {
    return teams.find(member => member.id === selectedTeamMember);
  };

  const getPreviewPermissions = () => {
    const teamMember = getSelectedTeamMember();
    if (!teamMember) return [];

    return applicationPages.map(page => ({
      ...page,
      willBeGranted: getRoleDefault(teamMember.role, page.page_key)
    }));
  };

  const previewPermissions = getPreviewPermissions();
  const grantedCount = previewPermissions.filter(p => p.willBeGranted).length;
  const totalCount = previewPermissions.length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Initialize Team Member Consent
          </CardTitle>
          <CardDescription>
            Set up default permissions for a team member based on their role. This will create initial consent settings that you can customize later.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Select Team Member</label>
            <Select value={selectedTeamMember} onValueChange={setSelectedTeamMember}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a team member to initialize consent for" />
              </SelectTrigger>
              <SelectContent>
                {teams.map(member => (
                  <SelectItem key={member.id} value={member.id}>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>{member.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {member.role}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedTeamMember && (
            <div className="border rounded-lg p-4 bg-muted/50">
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Permission Preview
              </h4>
              <p className="text-sm text-muted-foreground mb-3">
                Based on the {getSelectedTeamMember()?.role} role, {grantedCount} out of {totalCount} permissions will be granted by default.
              </p>
              
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                {previewPermissions.map(permission => (
                  <div key={permission.page_key} className="flex items-center gap-2 text-sm">
                    <div className={`h-2 w-2 rounded-full ${permission.willBeGranted ? 'bg-green-500' : 'bg-gray-300'}`} />
                    <span className={permission.willBeGranted ? 'text-foreground' : 'text-muted-foreground'}>
                      {permission.page_name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button 
            onClick={handleInitialize}
            disabled={!selectedTeamMember}
            className="w-full"
          >
            <Zap className="h-4 w-4 mr-2" />
            Initialize Default Permissions
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
