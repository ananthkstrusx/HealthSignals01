import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface Recipient {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  type: 'senior' | 'family';
  senior_id?: string;
  relationship?: string;
}

interface ProfileData {
  id: string;
  first_name: string | null;
  last_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
}

interface FamilyMemberData {
  id: string;
  family_member_name: string;
  contact_email: string | null;
  contact_phone: string | null;
  senior_id: string;
  relationship: string;
}

export const useSeniorRecipientsWithFamily = () => {
  const { user } = useAuth();
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecipients();
  }, [user]);

  const fetchRecipients = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // First, get the caregiver-senior relationships
      const { data: relationships, error: relationError } = await supabase
        .from('caregiver_seniors')
        .select('senior_id')
        .eq('caregiver_id', user.id);

      if (relationError) {
        console.error('Error fetching relationships:', relationError);
      }

      let seniorIds: string[] = [];

      if (relationships && relationships.length > 0) {
        seniorIds = relationships.map((r: any) => r.senior_id);
      } else {
        // Fallback: Get all profiles if no specific assignments
        const { data: allProfiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id')
          .limit(100);

        if (!profilesError && allProfiles) {
          seniorIds = allProfiles.map((p: any) => p.id);
        }
      }

      if (seniorIds.length === 0) {
        setRecipients([]);
        setLoading(false);
        return;
      }

      // Fetch senior profiles
      const { data: seniorProfiles, error: seniorError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email, contact_phone')
        .in('id', seniorIds);

      if (seniorError) {
        console.error('Error fetching senior profiles:', seniorError);
      }

      const seniorRecipients: Recipient[] = (seniorProfiles as ProfileData[] || []).map((profile) => ({
        id: profile.id,
        name: `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown',
        email: profile.contact_email,
        phone: profile.contact_phone,
        type: 'senior' as const,
      }));

      // Fetch family members for these seniors
      const { data: familyData, error: familyError } = await supabase
        .from('senior_family_members')
        .select('*')
        .in('senior_id', seniorIds);

      if (familyError) {
        console.error('Error fetching family members:', familyError);
      }

      const familyRecipients: Recipient[] = (familyData as FamilyMemberData[] || []).map((member) => ({
        id: member.id,
        name: member.family_member_name,
        email: member.contact_email,
        phone: member.contact_phone,
        type: 'family' as const,
        senior_id: member.senior_id,
        relationship: member.relationship,
      }));

      // Combine and sort: seniors first, then family members
      const allRecipients = [...seniorRecipients, ...familyRecipients];
      setRecipients(allRecipients);
    } catch (error) {
      console.error('Error fetching recipients:', error);
      setRecipients([]);
    } finally {
      setLoading(false);
    }
  };

  return { recipients, loading, refetch: fetchRecipients };
};

