import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface AuditEntry {
  id: string;
  ticket_id: string | null;
  action: string;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  performed_by: string | null;
  metadata: any;
  created_at: string;
}

export const useSupportAudit = () => {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAuditLog = useCallback(async (ticketId?: string) => {
    setLoading(true);
    try {
      let query = supabase.from('support_audit_log').select('*').order('created_at', { ascending: false }).limit(200);

      if (ticketId) {
        query = query.eq('ticket_id', ticketId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setEntries((data as unknown as AuditEntry[]) || []);
    } catch (error) {
      console.error('Error fetching audit log:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  return { entries, loading, fetchAuditLog };
};
