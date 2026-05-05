
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/user';
import { MedicalTeamMember } from '@/hooks/useMedicalTeams';

interface ConvertToUsersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamMembers: MedicalTeamMember[];
  onSuccess: () => void;
}

const roleMapping: Record<string, UserRole> = {
  'Physician': 'physician',
  'Nurse': 'nurse',
  'PA': 'pa_admin',
  'Medical Provider': 'physician',
  'Healthcare Provider': 'physician'
};

export const ConvertToUsersDialog: React.FC<ConvertToUsersDialogProps> = ({
  open,
  onOpenChange,
  teamMembers,
  onSuccess
}) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [organizationName, setOrganizationName] = useState('Trinity Health Inc');
  const [accessCode, setAccessCode] = useState('');
  const [userDetails, setUserDetails] = useState<Record<string, { email: string; password: string; role: UserRole }>>({});

  React.useEffect(() => {
    // Initialize user details for each team member
    const initialDetails: Record<string, { email: string; password: string; role: UserRole }> = {};
    teamMembers.forEach(member => {
      const email = member.email || `${member.name.toLowerCase().replace(/\s+/g, '.')}@trinityhealth.com`;
      const suggestedRole = roleMapping[member.role] || 'physician';
      
      initialDetails[member.id] = {
        email,
        password: generatePassword(),
        role: suggestedRole
      };
    });
    setUserDetails(initialDetails);
  }, [teamMembers]);

  const generatePassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  };

  const generateAccessCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setAccessCode(code);
  };

  const updateUserDetail = (memberId: string, field: string, value: string) => {
    setUserDetails(prev => ({
      ...prev,
      [memberId]: {
        ...prev[memberId],
        [field]: value
      }
    }));
  };

  const handleConvert = async () => {
    if (!organizationName || !accessCode) {
      toast({
        title: 'Missing Information',
        description: 'Please provide organization name and access code',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    
    try {
      console.log('Starting conversion process...');
      
      // Step 1: Create or find organization
      let organizationId: string;
      
      const { data: existingOrgs, error: orgCheckError } = await supabase
        .from('organizations')
        .select('id, name')
        .eq('name', organizationName);
      
      if (orgCheckError) throw orgCheckError;
      
      if (existingOrgs && existingOrgs.length > 0) {
        // Use the first existing organization
        organizationId = existingOrgs[0].id;
        console.log('Using existing organization:', organizationId);
      } else {
        const { data: newOrg, error: orgCreateError } = await supabase
          .from('organizations')
          .insert({
            name: organizationName,
            access_code: accessCode,
            code: accessCode
          })
          .select('id')
          .single();
          
        if (orgCreateError) throw orgCreateError;
        organizationId = newOrg.id;
        console.log('Created new organization:', organizationId);
      }

      // Step 2: Create users for each team member
      const createdUsers: Array<{ memberId: string; userId: string; email: string }> = [];
      
      for (const member of teamMembers) {
        const details = userDetails[member.id];
        if (!details) continue;
        
        console.log(`Creating user for ${member.name}...`);
        
        // Check if user already exists
        const { data: existingProfile, error: profileCheckError } = await supabase
          .from('profiles')
          .select('id')
          .eq('contact_email', details.email)
          .maybeSingle();
          
        if (profileCheckError) {
          console.error('Error checking existing profile:', profileCheckError);
          continue;
        }
        
        if (existingProfile) {
          console.log(`User already exists for ${details.email}, updating...`);
          
          // Update existing user
          const { error: updateError } = await supabase
            .from('profiles')
            .update({
              first_name: member.name.split(' ')[0],
              last_name: member.name.split(' ').slice(1).join(' '),
              role: details.role,
              organization_id: organizationId,
              is_active: true,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingProfile.id);
            
          if (updateError) {
            console.error('Error updating existing user:', updateError);
            continue;
          }
          
          createdUsers.push({
            memberId: member.id,
            userId: existingProfile.id,
            email: details.email
          });
        } else {
          // Create new user through Supabase Auth
          const { data: authData, error: authError } = await supabase.auth.signUp({
            email: details.email,
            password: details.password,
            options: {
              data: {
                first_name: member.name.split(' ')[0],
                last_name: member.name.split(' ').slice(1).join(' '),
                role: details.role,
                organization_id: organizationId,
              }
            }
          });

          if (authError) {
            console.error('Auth signup error:', authError);
            continue;
          }

          if (!authData.user) {
            console.error('User creation failed - no user returned');
            continue;
          }

          console.log('Auth user created:', authData.user.id);

          // Update the profile with additional data
          const { error: profileError } = await supabase
            .from('profiles')
            .update({
              contact_email: details.email,
              first_name: member.name.split(' ')[0],
              last_name: member.name.split(' ').slice(1).join(' '),
              role: details.role,
              organization_id: organizationId,
              is_active: true,
              updated_at: new Date().toISOString()
            })
            .eq('id', authData.user.id);

          if (profileError) {
            console.error('Profile update error:', profileError);
          }

          createdUsers.push({
            memberId: member.id,
            userId: authData.user.id,
            email: details.email
          });
        }
      }

      console.log('Created/updated users:', createdUsers);

      toast({
        title: 'Success!',
        description: `Created ${createdUsers.length} user accounts and assigned them to ${organizationName}`,
      });

      onSuccess();
      onOpenChange(false);

    } catch (error: any) {
      console.error('Error during conversion:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to convert team members to users',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Convert Medical Team to User Accounts</DialogTitle>
          <DialogDescription>
            Create user accounts for your medical team members and assign them to an organization
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Organization Setup */}
          <div className="space-y-4 p-4 border rounded-lg">
            <h3 className="font-medium">Organization Setup</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Organization Name</Label>
                <Input
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Trinity Health Inc"
                />
              </div>
              <div className="space-y-2">
                <Label>Access Code</Label>
                <div className="flex gap-2">
                  <Input
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                    placeholder="TH2024"
                    maxLength={6}
                  />
                  <Button onClick={generateAccessCode} variant="outline" size="sm">
                    Generate
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Team Members */}
          <div className="space-y-4">
            <h3 className="font-medium">Team Members ({teamMembers.length})</h3>
            {teamMembers.map((member) => (
              <div key={member.id} className="p-4 border rounded-lg space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">{member.name}</h4>
                    <p className="text-sm text-muted-foreground">{member.specialty} • {member.role}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      value={userDetails[member.id]?.email || ''}
                      onChange={(e) => updateUserDetail(member.id, 'email', e.target.value)}
                      placeholder="email@trinityhealth.com"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        value={userDetails[member.id]?.password || ''}
                        onChange={(e) => updateUserDetail(member.id, 'password', e.target.value)}
                        placeholder="Generated password"
                      />
                      <Button 
                        onClick={() => updateUserDetail(member.id, 'password', generatePassword())}
                        variant="outline" 
                        size="sm"
                      >
                        Generate
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>System Role</Label>
                    <Select
                      value={userDetails[member.id]?.role || 'physician'}
                      onValueChange={(value: UserRole) => updateUserDetail(member.id, 'role', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="physician">Physician</SelectItem>
                        <SelectItem value="nurse">Nurse</SelectItem>
                        <SelectItem value="pa_admin">PA Admin</SelectItem>
                        <SelectItem value="org_admin">Organization Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleConvert} disabled={loading}>
              {loading ? 'Converting...' : 'Create User Accounts'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
