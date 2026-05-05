
import { supabase } from '@/integrations/supabase/client';
import { ApplicationPage, PageConsent } from './types';

export const fetchApplicationPages = async (): Promise<ApplicationPage[]> => {
  const { data, error } = await supabase
    .from('application_pages' as any)
    .select('*')
    .order('category', { ascending: true })
    .order('page_name', { ascending: true });

  if (error) throw error;
  return (data as unknown as ApplicationPage[]) || [];
};

export const fetchPageConsents = async (userId: string): Promise<PageConsent[]> => {
  const { data, error } = await supabase
    .from('patient_page_consents' as any)
    .select('*')
    .eq('patient_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as unknown as PageConsent[]) || [];
};

export const upsertPageConsent = async (
  userId: string,
  medicalTeamMemberId: string,
  pageKey: string,
  granted: boolean,
  notes?: string,
  expiresAt?: string,
  revokedAt?: string
): Promise<PageConsent> => {
  const { data, error } = await supabase
    .from('patient_page_consents' as any)
    .upsert({
      patient_id: userId,
      medical_team_member_id: medicalTeamMemberId,
      page_key: pageKey,
      granted,
      granted_at: granted ? new Date().toISOString() : null,
      revoked_at: revokedAt || null,
      expires_at: expiresAt || null,
      notes: notes || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as unknown as PageConsent;
};
