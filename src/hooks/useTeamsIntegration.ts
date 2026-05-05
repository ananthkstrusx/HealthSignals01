import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface TeamsCredentials {
  access_token: string;
  refresh_token?: string;
  expires_at: string;
}

interface TeamsEvent {
  id: string;
  subject: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  onlineMeeting?: {
    joinUrl: string;
  };
}

export const useTeamsIntegration = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const createTeamsMeeting = useCallback(async (
    appointmentId: string,
    subject: string,
    startDateTime: string,
    endDateTime: string,
    patientEmail?: string
  ): Promise<{ joinUrl: string; eventId: string } | null> => {
    try {
      setLoading(true);
      
      // Check if Teams is connected first
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data: tokenData } = await supabase
        .from('teams_tokens')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!tokenData) {
        toast({
          title: 'Microsoft Teams Not Connected',
          description: 'Please connect your Microsoft Teams account first',
          variant: 'destructive',
        });
        return null;
      }
      
      // Call edge function to create Teams meeting
      const { data, error } = await supabase.functions.invoke('teams-create-meeting', {
        body: {
          appointmentId,
          subject,
          startDateTime,
          endDateTime,
          patientEmail,
        },
      });

      if (error) throw error;

      // Update appointment with Teams meeting details
      await supabase
        .from('appointments')
        .update({
          teams_join_url: data.joinUrl,
          teams_event_id: data.eventId,
          teams_online_meeting_id: data.onlineMeetingId,
          is_synced_to_teams: true,
        })
        .eq('id', appointmentId);

      toast({
        title: 'Success',
        description: 'Teams meeting created successfully',
      });

      return { joinUrl: data.joinUrl, eventId: data.eventId };
    } catch (error) {
      console.error('Error creating Teams meeting:', error);
      toast({
        title: 'Error',
        description: 'Failed to create Teams meeting',
        variant: 'destructive',
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const syncCalendar = useCallback(async (providerId: string): Promise<boolean> => {
    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke('teams-sync-calendar', {
        body: { providerId },
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Calendar synced with Microsoft Teams',
      });

      return true;
    } catch (error) {
      console.error('Error syncing calendar:', error);
      toast({
        title: 'Error',
        description: 'Failed to sync calendar',
        variant: 'destructive',
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const connectTeamsAccount = useCallback(async (): Promise<void> => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        toast({
          title: 'Authentication Required',
          description: 'Please sign in to connect Microsoft Teams',
          variant: 'destructive',
        });
        return
      }

      // Initiate Microsoft OAuth flow
      const clientId = import.meta.env.VITE_MICROSOFT_CLIENT_ID || 'YOUR_CLIENT_ID'
      const tenantId = import.meta.env.VITE_MICROSOFT_TENANT_ID || 'common'
      const redirectUri = `${window.location.origin}/auth/microsoft/callback`
      const scope = 'User.Read OnlineMeetings.ReadWrite Calendars.ReadWrite offline_access openid email profile'
      
      const authUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?` +
        `client_id=${clientId}` +
        `&response_type=code` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&scope=${encodeURIComponent(scope)}` +
        `&state=${user.id}` +
        `&prompt=consent`

      // Redirect to Microsoft login
      window.location.href = authUrl
    } catch (error) {
      console.error('Error connecting Teams:', error);
      toast({
        title: 'Error',
        description: 'Failed to connect Microsoft Teams',
        variant: 'destructive',
      });
    }
  }, [toast]);

  const checkConnection = useCallback(async (userId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from('teams_integration_settings')
        .select('is_active')
        .eq('user_id', userId)
        .single();

      if (error) throw error;
      
      setIsConnected(data?.is_active || false);
      return data?.is_active || false;
    } catch (error) {
      console.error('Error checking Teams connection:', error);
      return false;
    }
  }, []);

  return {
    loading,
    isConnected,
    createTeamsMeeting,
    syncCalendar,
    connectTeamsAccount,
    checkConnection,
  };
};
