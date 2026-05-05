import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useSampleDataSeeder = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const createSampleData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Create sample physicians
      const physicians = [
        {
          name: 'Dr. Sarah Johnson',
          role: 'physician' as const,
          specialization: 'Geriatric Medicine',
          email: 'sarah.johnson@forecura.health',
          phone: '+1-555-0101',
          profile_image_url: null,
          bio: 'Board-certified geriatrician with 15 years of experience in senior care',
          credentials: 'MD, Board Certified in Geriatric Medicine',
          languages: ['English', 'Spanish'],
        },
        {
          name: 'Dr. Michael Chen',
          role: 'physician' as const,
          specialization: 'Internal Medicine',
          email: 'michael.chen@forecura.health',
          phone: '+1-555-0102',
          profile_image_url: null,
          bio: 'Specializes in chronic disease management for elderly patients',
          credentials: 'MD, FACP, Board Certified in Internal Medicine',
          languages: ['English', 'Mandarin'],
        },
      ];

      // Create sample nurses
      const nurses = [
        {
          name: 'Jennifer Martinez',
          role: 'nurse' as const,
          specialization: 'Home Health Care',
          email: 'jennifer.martinez@forecura.health',
          phone: '+1-555-0201',
          profile_image_url: null,
          bio: 'Registered nurse with expertise in home care for seniors',
          credentials: 'RN, BSN',
          languages: ['English', 'Spanish'],
        },
        {
          name: 'Robert Williams',
          role: 'nurse' as const,
          specialization: 'Wound Care',
          email: 'robert.williams@forecura.health',
          phone: '+1-555-0202',
          profile_image_url: null,
          bio: 'Certified wound care specialist with 10 years experience',
          credentials: 'RN, CWCN',
          languages: ['English'],
        },
      ];

      // Create sample PAs
      const pas = [
        {
          name: 'Emily Thompson',
          role: 'physician_assistant' as const,
          specialization: 'Primary Care',
          email: 'emily.thompson@forecura.health',
          phone: '+1-555-0301',
          profile_image_url: null,
          bio: 'Physician assistant dedicated to preventive care and wellness',
          credentials: 'PA-C, MPAS',
          languages: ['English'],
        },
        {
          name: 'David Rodriguez',
          role: 'physician_assistant' as const,
          specialization: 'Chronic Disease Management',
          email: 'david.rodriguez@forecura.health',
          phone: '+1-555-0302',
          profile_image_url: null,
          bio: 'Experienced in managing diabetes, hypertension, and heart disease',
          credentials: 'PA-C, MS',
          languages: ['English', 'Spanish'],
        },
      ];

      // Insert all medical team members
      const allMembers = [...physicians, ...nurses, ...pas];
      // @ts-ignore - Types will be regenerated after migration
      const { data: insertedMembers, error: membersError } = await supabase
        .from('medical_team_members')
        .insert(allMembers)
        .select();

      if (membersError) throw membersError;

      // Create sample family members
      const familyMembers = [
        {
          name: 'John Smith',
          relationship: 'Son',
          email: 'john.smith@email.com',
          phone: '+1-555-1001',
          is_primary_contact: true,
          can_book_appointments: true,
          senior_id: user.id,
        },
        {
          name: 'Mary Smith',
          relationship: 'Daughter',
          email: 'mary.smith@email.com',
          phone: '+1-555-1002',
          is_primary_contact: false,
          can_book_appointments: true,
          senior_id: user.id,
        },
      ];

      // @ts-ignore - Types will be regenerated after migration
      const { error: familyError } = await supabase
        .from('family_members')
        .insert(familyMembers);

      if (familyError) throw familyError;

      toast({
        title: 'Success',
        description: `Created ${insertedMembers?.length} medical team members and ${familyMembers.length} family members`,
      });

      return true;
    } catch (error) {
      console.error('Error creating sample data:', error);
      toast({
        title: 'Error',
        description: 'Failed to create sample data',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { createSampleData, loading };
};
