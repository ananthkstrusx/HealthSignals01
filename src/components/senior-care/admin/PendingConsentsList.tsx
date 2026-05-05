import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Clock, Mail, Phone, MessageSquare, Smartphone } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

interface PendingConsent {
  id: string;
  senior_name: string;
  senior_contact_email: string;
  senior_contact_phone: string;
  consent_channel: string;
  created_at: string;
  notes: string;
  requester_first_name: string;
  requester_last_name: string;
}

export const PendingConsentsList: React.FC = () => {
  const [pending, setPending] = useState<PendingConsent[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchPendingConsents();
    
    // Real-time subscription
    const channel = supabase
      .channel('pending-consents-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'senior_consent_management',
          filter: 'consent_status=eq.pending'
        },
        () => {
          fetchPendingConsents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchPendingConsents = async () => {
    if (!user) return;

    try {
      // Query senior_consent_management directly instead of view
      const { data, error } = await supabase
        .from('senior_consent_management')
        .select('id, senior_name, senior_contact_email, senior_contact_phone, consent_channel, notes, created_at')
        .eq('consent_status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Map to expected format
      const formattedData = (data || []).map((item: any) => ({
        id: item.id,
        senior_name: item.senior_name,
        senior_contact_email: item.senior_contact_email,
        senior_contact_phone: item.senior_contact_phone,
        consent_channel: item.consent_channel || 'app',
        created_at: item.created_at,
        notes: item.notes,
        requester_first_name: '',
        requester_last_name: '',
      }));
      
      setPending(formattedData);
    } catch (error) {
      console.error('[CONSENT-QUERY] PendingConsentsList.fetchPendingConsents:', error);
    } finally {
      setLoading(false);
    }
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'app': return <Smartphone className="h-4 w-4" />;
      case 'sms': return <MessageSquare className="h-4 w-4" />;
      case 'email': return <Mail className="h-4 w-4" />;
      default: return <Smartphone className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Pending Consents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">Loading pending consents...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-orange-600 animate-pulse" />
          Pending Consents ({pending.length})
        </CardTitle>
        <CardDescription>
          Waiting for senior approval
        </CardDescription>
      </CardHeader>
      <CardContent>
        {pending.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Clock className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p>No pending consents</p>
            <p className="text-sm">All enrolled seniors have responded to consent requests</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pending.map((item) => (
              <div
                key={item.id}
                className="border border-orange-200 dark:border-orange-800 rounded-lg p-4 bg-orange-50/50 dark:bg-orange-950/20"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold">{item.senior_name}</h3>
                    <p className="text-xs text-muted-foreground">
                      Requested {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  <Badge variant="outline" className="flex items-center gap-1">
                    {getChannelIcon(item.consent_channel)}
                    {item.consent_channel}
                  </Badge>
                </div>

                <div className="space-y-1 text-sm mb-3">
                  {item.senior_contact_email && (
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3 w-3" />
                      {item.senior_contact_email}
                    </p>
                  )}
                  {item.senior_contact_phone && (
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      {item.senior_contact_phone}
                    </p>
                  )}
                  {(item.requester_first_name || item.requester_last_name) && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Requested by: {item.requester_first_name} {item.requester_last_name}
                    </p>
                  )}
                </div>

                {item.notes && (
                  <div className="text-xs text-muted-foreground bg-background/50 rounded p-2">
                    {item.notes}
                  </div>
                )}

                <div className="flex items-center gap-2 mt-3 text-xs text-orange-700 dark:text-orange-400">
                  <Clock className="h-3 w-3 animate-pulse" />
                  <span>Awaiting senior's response in {item.consent_channel} channel</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
