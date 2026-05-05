import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Users, Calendar, Phone, Mail, MapPin, UserPlus, CheckCircle, Clock, XCircle, Hash, User } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { ViewPatientProfileDialog } from '../dialogs/ViewPatientProfileDialog';
import { AddFamilyMemberDialog } from '../dialogs/AddFamilyMemberDialog';
import { FamilyMember } from '@/hooks/useSeniorFamilyMembers';

interface EnrolledSenior {
  id: string;
  senior_id: string | null;
  senior_name: string;
  senior_contact_email: string;
  senior_contact_phone: string;
  date_of_birth: string;
  gender: string;
  address: string;
  care_plan_type: string;
  consent_status: string;
  consent_channel: string;
  created_at: string;
  doctor_first_name?: string;
  doctor_last_name?: string;
  familyMembers?: FamilyMember[];
}

export const EnrolledSeniorsList: React.FC = () => {
  const [seniors, setSeniors] = useState<EnrolledSenior[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSenior, setSelectedSenior] = useState<EnrolledSenior | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [familyDialogOpen, setFamilyDialogOpen] = useState(false);
  const [expandedAlphabets, setExpandedAlphabets] = useState<string[]>([]);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchEnrolledSeniors();
    
    // Real-time subscription for consent management changes
    const consentChannel = supabase
      .channel('enrolled-seniors-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'senior_consent_management'
        },
        () => {
          fetchEnrolledSeniors();
        }
      )
      .subscribe();

    // Real-time subscription for family member changes
    const familyChannel = supabase
      .channel('family-members-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'senior_family_members'
        },
        () => {
          fetchEnrolledSeniors();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(consentChannel);
      supabase.removeChannel(familyChannel);
    };
  }, [user]);

  const fetchEnrolledSeniors = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('senior_consent_management')
        .select('id, senior_id, senior_name, senior_contact_email, senior_contact_phone, date_of_birth, gender, address, care_plan_type, consent_status, consent_channel, created_at')
        .eq('caregiver_id', user.id)
        .order('senior_name', { ascending: true });

      if (error) throw error;
      
      // Fetch family members for each senior
      const seniorsWithFamily = await Promise.all(
        (data || []).map(async (senior) => {
          if (senior.senior_id) {
            const { data: familyData } = await supabase
              .from('senior_family_members' as any)
              .select('*')
              .eq('senior_id', senior.senior_id)
              .order('is_primary_contact', { ascending: false });
            
            return { ...senior, familyMembers: (familyData || []) as unknown as FamilyMember[] };
          }
          return { ...senior, familyMembers: [] as FamilyMember[] };
        })
      );
      
      setSeniors(seniorsWithFamily);
    } catch (error) {
      console.error('Error fetching enrolled seniors:', error);
    } finally {
      setLoading(false);
    }
  };


  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
            <CheckCircle className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      case 'declined':
        return (
          <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
            <XCircle className="h-3 w-3 mr-1" />
            Declined
          </Badge>
        );
      case 'draft':
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            Draft
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            <Clock className="h-3 w-3 mr-1" />
            Unknown
          </Badge>
        );
    }
  };

  const getPlanBadgeColor = (plan: string) => {
    switch (plan) {
      case 'chronic': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'transitional': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'preventive': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
    }
  };

  // Group seniors by first letter
  const groupedSeniors = seniors.reduce((acc, senior) => {
    const firstLetter = senior.senior_name.charAt(0).toUpperCase();
    if (!acc[firstLetter]) {
      acc[firstLetter] = [];
    }
    acc[firstLetter].push(senior);
    return acc;
  }, {} as Record<string, EnrolledSenior[]>);

  const alphabetKeys = Object.keys(groupedSeniors).sort();

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Enrolled Seniors
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">Loading enrolled seniors...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          All Enrolled Seniors ({seniors.length})
        </CardTitle>
        <CardDescription>
          View all enrolled seniors in the facility.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {seniors.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>No seniors enrolled yet</p>
            <p className="text-sm">Start by enrolling seniors in the Enrollment tab</p>
          </div>
        ) : (
          <Accordion type="multiple" className="w-full space-y-2" value={expandedAlphabets} onValueChange={setExpandedAlphabets}>
            {alphabetKeys.map((letter) => (
              <AccordionItem key={letter} value={letter} className="border rounded-lg">
                <AccordionTrigger className="px-4 hover:no-underline hover:bg-accent/50">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10 text-primary font-bold text-lg">
                      {letter}
                    </div>
                    <span className="font-semibold">
                      {groupedSeniors[letter].length} {groupedSeniors[letter].length === 1 ? 'Senior' : 'Seniors'}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <div className="space-y-4 pt-2">
                    {groupedSeniors[letter].map((senior) => (
                      <div
                        key={senior.id}
                        className="border rounded-lg p-4 bg-card hover:bg-accent/30 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg">{senior.senior_name}</h3>
                            {senior.senior_id && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                <Hash className="h-3 w-3" />
                                ID: {senior.senior_id.substring(0, 8)}...
                              </p>
                            )}
                            {senior.date_of_birth && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                                <Calendar className="h-3 w-3" />
                                DOB: {format(new Date(senior.date_of_birth), 'MMM d, yyyy')}
                                {senior.gender && ` • ${senior.gender}`}
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground mt-1">
                              Enrolled {formatDistanceToNow(new Date(senior.created_at), { addSuffix: true })}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {getStatusBadge(senior.consent_status)}
                            {senior.care_plan_type && (
                              <Badge className={getPlanBadgeColor(senior.care_plan_type)}>
                                {senior.care_plan_type}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2 text-sm mb-4">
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
                        </div>

                        {/* Family Members Section */}
                        {senior.familyMembers && senior.familyMembers.length > 0 && (
                          <div className="border-t pt-3 mb-3">
                            <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                              <Users className="h-4 w-4" />
                              Family Members ({senior.familyMembers.length})
                            </h4>
                            <div className="space-y-2">
                              {senior.familyMembers.map((member) => (
                                <div key={member.id} className="bg-muted/50 rounded p-2 text-xs">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1">
                                      <p className="font-medium flex items-center gap-1">
                                        <User className="h-3 w-3" />
                                        {member.family_member_name}
                                        {member.is_primary_contact && (
                                          <Badge variant="secondary" className="text-[10px] h-4 px-1">Primary</Badge>
                                        )}
                                      </p>
                                      <p className="text-muted-foreground capitalize">{member.relationship}</p>
                                    </div>
                                  </div>
                                  <div className="mt-1 space-y-0.5">
                                    {member.contact_email && (
                                      <p className="text-muted-foreground flex items-center gap-1">
                                        <Mail className="h-3 w-3" />
                                        {member.contact_email}
                                      </p>
                                    )}
                                    {member.contact_phone && (
                                      <p className="text-muted-foreground flex items-center gap-1">
                                        <Phone className="h-3 w-3" />
                                        {member.contact_phone}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {senior.consent_status === 'approved' && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                setSelectedSenior(senior);
                                setProfileDialogOpen(true);
                              }}
                              className="touch-manipulation"
                            >
                              View Profile
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                setSelectedSenior(senior);
                                setFamilyDialogOpen(true);
                              }}
                              disabled={!senior.senior_id}
                              className="touch-manipulation"
                            >
                              Add Family Member
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </CardContent>

      {selectedSenior && (
        <>
          <ViewPatientProfileDialog
            open={profileDialogOpen}
            onOpenChange={setProfileDialogOpen}
            patientId={selectedSenior.id}
          />
          {selectedSenior.senior_id && (
            <AddFamilyMemberDialog
              open={familyDialogOpen}
              onOpenChange={setFamilyDialogOpen}
              seniorId={selectedSenior.senior_id}
            />
          )}
        </>
      )}
    </Card>
  );
};
