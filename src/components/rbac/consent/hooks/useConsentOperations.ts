
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

type ConsentScope = 'clinical' | 'family' | 'research' | 'request' | 'full' | 'vitals_only' | 'notes_only' | 'limited_time';
type ConsentStatus = 'active' | 'revoked' | 'expired';

export const useConsentOperations = () => {
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);

  const createConsent = async (patientId: string, grantedToUserId: string, scope: ConsentScope) => {
    if (!patientId || !grantedToUserId || !scope) {
      toast({
        title: 'Error',
        description: 'Missing required information for consent creation',
        variant: 'destructive'
      });
      return { success: false };
    }

    setIsCreating(true);
    
    try {
      console.log('Creating consent:', { patientId, grantedToUserId, scope });
      
      // Check if consent already exists to prevent duplicates
      const { data: existingConsent, error: checkError } = await supabase
        .from('patient_consents')
        .select('id')
        .eq('patient_id', patientId)
        .eq('granted_to_user_id', grantedToUserId)
        .eq('status', 'active')
        .maybeSingle();

      // Handle RLS errors gracefully
      if (checkError && !checkError.message?.includes('RLS')) {
        console.error('Error checking existing consent:', checkError);
      }

      if (existingConsent) {
        toast({
          title: 'Consent Already Exists',
          description: 'You have already granted consent to this team member',
          variant: 'destructive'
        });
        return { success: false };
      }

      // Create new consent with simplified approach to avoid RLS issues
      const { data, error } = await supabase
        .from('patient_consents')
        .insert({
          patient_id: patientId,
          granted_to_user_id: grantedToUserId,
          scope: scope,
          status: 'active' as ConsentStatus,
          valid_from: new Date().toISOString()
        })
        .select('id')
        .single();

      if (error) {
        console.error('Consent creation failed:', error);
        
        // Handle specific RLS and policy errors more gracefully
        if (error.code === '42501' || error.message?.includes('RLS') || error.message?.includes('policy')) {
          toast({
            title: 'Permission Issue',
            description: 'There may be a database configuration issue. Please contact your administrator.',
            variant: 'destructive'
          });
        } else if (error.code === '23505') {
          toast({
            title: 'Consent Already Exists',
            description: 'You have already granted consent to this team member',
            variant: 'destructive'
          });
        } else {
          toast({
            title: 'Error',
            description: error.message || 'Failed to create consent',
            variant: 'destructive'
          });
        }
        
        return { success: false, error };
      }

      console.log('Consent created successfully:', data);
      
      toast({
        title: 'Success',
        description: 'Consent granted successfully',
      });

      return { success: true, data };
      
    } catch (error: any) {
      console.error('Unexpected error during consent creation:', error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred while creating consent',
        variant: 'destructive'
      });
      return { success: false, error };
    } finally {
      setIsCreating(false);
    }
  };

  const revokeConsent = async (consentId: string, patientId: string) => {
    try {
      console.log('Revoking consent:', { consentId, patientId });
      
      const { error } = await supabase
        .from('patient_consents')
        .update({ 
          status: 'revoked' as ConsentStatus,
          valid_until: new Date().toISOString()
        })
        .eq('id', consentId)
        .eq('patient_id', patientId);
        
      if (error) {
        console.error('Error revoking consent:', error);
        
        // Handle RLS errors gracefully
        if (error.code === '42501' || error.message?.includes('RLS') || error.message?.includes('policy')) {
          toast({
            title: 'Permission Issue',
            description: 'There may be a database configuration issue. Please contact your administrator.',
            variant: 'destructive'
          });
        } else {
          toast({
            title: 'Error',
            description: 'Failed to revoke consent',
            variant: 'destructive'
          });
        }
        return { success: false, error };
      }
      
      toast({
        title: 'Success',
        description: 'Consent revoked successfully',
      });
      
      return { success: true };
      
    } catch (error: any) {
      console.error('Error revoking consent:', error);
      toast({
        title: 'Error',
        description: 'Failed to revoke consent',
        variant: 'destructive'
      });
      return { success: false, error };
    }
  };

  return {
    createConsent,
    revokeConsent,
    isCreating
  };
};
