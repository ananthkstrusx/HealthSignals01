import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Users, Calendar, Phone, Mail, MapPin, UserPlus } from 'lucide-react';
import { format } from 'date-fns';

interface ActiveSenior {
  id: string;
  senior_name: string;
  senior_contact_email: string;
  senior_contact_phone: string;
  date_of_birth: string;
  gender: string;
  address: string;
  care_plan_type: string;
  created_at: string;
  doctor_first_name: string;
  doctor_last_name: string;
}

interface OrganizationUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
}

export const ActiveSeniorsList: React.FC = () => {
  const [seniors, setSeniors] = useState<ActiveSenior[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSenior, setSelectedSenior] = useState<ActiveSenior | null>(null);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [showFamilyDialog, setShowFamilyDialog] = useState(false);
  const [organizationUsers, setOrganizationUsers] = useState<OrganizationUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [relationship, setRelationship] = useState('');
  const [addingFamily, setAddingFamily] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchActiveSeniors();
    fetchOrganizationUsers();
  }, [user]);

  const fetchOrganizationUsers = async () => {
    if (!user) return;

    try {
      // Get user's organizations
      const { data: userOrgs, error: orgsError } = await supabase
        .from('user_organizations')
        .select('organization_id')
        .eq('user_id', user.id);

      if (orgsError) throw orgsError;

      const orgIds = userOrgs?.map(o => o.organization_id) || [];
      if (orgIds.length === 0) return;

      // Get all users in those organizations
      const { data: orgUsers, error: orgUsersError } = await supabase
        .from('user_organizations')
        .select('user_id')
        .in('organization_id', orgIds);

      if (orgUsersError) throw orgUsersError;

      const userIds = [...new Set(orgUsers?.map(u => u.user_id) || [])];

      // Get user roles
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', userIds)
        .in('role', ['patient', 'family_member']);

      if (rolesError) throw rolesError;

      const roleMap = new Map(roles?.map(r => [r.user_id, r.role]) || []);

      // Get profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, contact_email, first_name, last_name')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      const users: OrganizationUser[] = (profiles || [])
        .filter(p => roleMap.has(p.id))
        .map(p => ({
          id: p.id,
          email: p.contact_email || '',
          first_name: p.first_name || '',
          last_name: p.last_name || '',
          role: roleMap.get(p.id) || ''
        }))
        .filter(u => u.id && u.email && (u.first_name || u.last_name));

      setOrganizationUsers(users);
    } catch (error) {
      console.error('Error fetching organization users:', error);
    }
  };

  const fetchActiveSeniors = async () => {
    if (!user) return;

    try {
      // Query senior_consent_management directly instead of view
      const { data, error } = await supabase
        .from('senior_consent_management')
        .select('id, senior_name, senior_contact_email, senior_contact_phone, date_of_birth, gender, address, care_plan_type, created_at')
        .eq('consent_status', 'approved')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Map to expected format
      const formattedData = (data || []).map((item: any) => ({
        id: item.id,
        senior_name: item.senior_name,
        senior_contact_email: item.senior_contact_email,
        senior_contact_phone: item.senior_contact_phone,
        date_of_birth: item.date_of_birth,
        gender: item.gender,
        address: item.address,
        care_plan_type: item.care_plan_type,
        created_at: item.created_at,
        doctor_first_name: '',
        doctor_last_name: '',
      }));
      
      setSeniors(formattedData);
    } catch (error) {
      console.error('[CONSENT-QUERY] ActiveSeniorsList.fetchActiveSeniors:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPlanBadgeColor = (plan: string) => {
    switch (plan) {
      case 'chronic': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'transitional': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      default: return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Active Seniors
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">Loading active seniors...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5 text-blue-600" />
          Active Seniors ({seniors.length})
        </CardTitle>
        <CardDescription>
          Seniors who have approved care team access
        </CardDescription>
      </CardHeader>
      <CardContent>
        {seniors.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>No active seniors yet</p>
            <p className="text-sm">Enrolled seniors will appear here once they approve consent</p>
          </div>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {seniors
              .sort((a, b) => a.senior_name.localeCompare(b.senior_name))
              .map((senior) => (
                <AccordionItem key={senior.id} value={senior.id}>
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center justify-between w-full pr-4">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-base">{senior.senior_name}</h3>
                        {senior.date_of_birth && (
                          <span className="text-sm text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(senior.date_of_birth), 'MMM d, yyyy')}
                          </span>
                        )}
                      </div>
                      <Badge className={getPlanBadgeColor(senior.care_plan_type)}>
                        {senior.care_plan_type}
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="pt-2 space-y-4">
                      <div className="space-y-2 text-sm">
                        {senior.senior_contact_email && (
                          <p className="flex items-center gap-2 text-muted-foreground">
                            <Mail className="h-4 w-4" />
                            {senior.senior_contact_email}
                          </p>
                        )}
                        {senior.senior_contact_phone && (
                          <p className="flex items-center gap-2 text-muted-foreground">
                            <Phone className="h-4 w-4" />
                            {senior.senior_contact_phone}
                          </p>
                        )}
                        {senior.address && (
                          <p className="flex items-center gap-2 text-muted-foreground">
                            <MapPin className="h-4 w-4" />
                            {senior.address}
                          </p>
                        )}
                        {(senior.doctor_first_name || senior.doctor_last_name) && (
                          <p className="flex items-center gap-2 text-muted-foreground">
                            <UserPlus className="h-4 w-4" />
                            Dr. {senior.doctor_first_name} {senior.doctor_last_name}
                          </p>
                        )}
                        {senior.gender && (
                          <p className="flex items-center gap-2 text-muted-foreground">
                            Gender: {senior.gender}
                          </p>
                        )}
                      </div>

                      <div className="flex gap-2 pt-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setSelectedSenior(senior);
                            setShowProfileDialog(true);
                          }}
                        >
                          View Profile
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setSelectedSenior(senior);
                            setShowFamilyDialog(true);
                          }}
                        >
                          Add Family Member
                        </Button>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
          </Accordion>
        )}
      </CardContent>

      {/* Senior Profile Dialog */}
      <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Senior Profile</DialogTitle>
            <DialogDescription>
              Detailed information for {selectedSenior?.senior_name}
            </DialogDescription>
          </DialogHeader>
          {selectedSenior && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Name</label>
                  <p className="text-base">{selectedSenior.senior_name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Care Plan</label>
                  <Badge className={getPlanBadgeColor(selectedSenior.care_plan_type)}>
                    {selectedSenior.care_plan_type}
                  </Badge>
                </div>
                {selectedSenior.date_of_birth && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Date of Birth</label>
                    <p className="text-base">{format(new Date(selectedSenior.date_of_birth), 'MMM d, yyyy')}</p>
                  </div>
                )}
                {selectedSenior.gender && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Gender</label>
                    <p className="text-base">{selectedSenior.gender}</p>
                  </div>
                )}
                {selectedSenior.senior_contact_email && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Email</label>
                    <p className="text-base">{selectedSenior.senior_contact_email}</p>
                  </div>
                )}
                {selectedSenior.senior_contact_phone && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Phone</label>
                    <p className="text-base">{selectedSenior.senior_contact_phone}</p>
                  </div>
                )}
              </div>
              {selectedSenior.address && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Address</label>
                  <p className="text-base">{selectedSenior.address}</p>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-muted-foreground">Enrolled On</label>
                <p className="text-base">{format(new Date(selectedSenior.created_at), 'MMM d, yyyy')}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Family Member Dialog */}
      <Dialog open={showFamilyDialog} onOpenChange={(open) => {
        setShowFamilyDialog(open);
        if (!open) {
          setSelectedUserId('');
          setRelationship('');
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Family Member</DialogTitle>
            <DialogDescription>
              Add a family member for {selectedSenior?.senior_name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select User *</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a registered user" />
                </SelectTrigger>
                <SelectContent>
                  {organizationUsers.length === 0 ? (
                    <SelectItem value="none" disabled>No users available</SelectItem>
                  ) : (
                    organizationUsers
                      .filter(user => user.id)
                      .map(user => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.first_name} {user.last_name} ({user.email})
                        </SelectItem>
                      ))
                  )}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Users from your organization with Patient or Family Member roles
              </p>
            </div>

            <div className="space-y-2">
              <Label>Relationship *</Label>
              <Select value={relationship} onValueChange={setRelationship}>
                <SelectTrigger>
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="spouse">Spouse</SelectItem>
                  <SelectItem value="child">Child</SelectItem>
                  <SelectItem value="sibling">Sibling</SelectItem>
                  <SelectItem value="parent">Parent</SelectItem>
                  <SelectItem value="grandchild">Grandchild</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowFamilyDialog(false)}
                disabled={addingFamily}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  if (!selectedUserId || !relationship || !selectedSenior || !user) {
                    toast({
                      title: "Missing Information",
                      description: "Please select a user and relationship",
                      variant: "destructive"
                    });
                    return;
                  }

                  setAddingFamily(true);
                  try {
                    const { error } = await supabase
                      .from('senior_family_approvals')
                      .insert({
                        senior_id: selectedSenior.id,
                        family_member_id: selectedUserId,
                        requested_by: user.id,
                        approval_status: 'pending',
                        requested_permissions: {
                          relationship,
                          can_view_medical_records: false,
                          can_book_appointments: false,
                          can_receive_updates: true
                        }
                      });

                    if (error) throw error;

                    toast({
                      title: "Success",
                      description: "Family member approval request sent"
                    });

                    setShowFamilyDialog(false);
                    setSelectedUserId('');
                    setRelationship('');
                  } catch (error: any) {
                    console.error('Error adding family member:', error);
                    toast({
                      title: "Error",
                      description: error.message || "Failed to add family member",
                      variant: "destructive"
                    });
                  } finally {
                    setAddingFamily(false);
                  }
                }}
                disabled={addingFamily || !selectedUserId || !relationship}
              >
                {addingFamily ? 'Adding...' : 'Add Family Member'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
