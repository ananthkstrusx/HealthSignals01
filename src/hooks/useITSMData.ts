import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface SupportTicket {
  id: string;
  title: string;
  description: string;
  issue_type: string;
  priority: string;
  status: string;
  category: string;
  source: string;
  application: string | null;
  environment: string;
  assigned_team: string | null;
  assignee: string | null;
  reporter_email: string | null;
  user_id: string;
  lovable_module: string | null;
  diagnostic_data: any;
  escalation_level: number;
  sla_deadline: string | null;
  ai_classification: any;
  resolution_notes: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketFilters {
  status?: string;
  priority?: string;
  category?: string;
  source?: string;
  assigned_team?: string;
  environment?: string;
  search?: string;
}

export const useITSMData = (filters?: TicketFilters) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  const filterStatus = filters?.status;
  const filterPriority = filters?.priority;
  const filterCategory = filters?.category;
  const filterSource = filters?.source;
  const filterTeam = filters?.assigned_team;
  const filterEnv = filters?.environment;
  const filterSearch = filters?.search;

  const fetchTickets = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      let query = supabase.from('support_tickets').select('*', { count: 'exact' });

      if (filterStatus && filterStatus !== 'all') {
        query = query.eq('status', filterStatus);
      }
      if (filterPriority && filterPriority !== 'all') {
        query = query.eq('priority', filterPriority);
      }
      if (filterCategory && filterCategory !== 'all') {
        query = query.eq('category', filterCategory);
      }
      if (filterSource && filterSource !== 'all') {
        query = query.eq('source', filterSource);
      }
      if (filterTeam && filterTeam !== 'all') {
        query = query.eq('assigned_team', filterTeam);
      }
      if (filterEnv && filterEnv !== 'all') {
        query = query.eq('environment', filterEnv);
      }
      if (filterSearch) {
        query = query.or(`title.ilike.%${filterSearch}%,description.ilike.%${filterSearch}%`);
      }

      query = query.order('created_at', { ascending: false });

      const { data, error, count } = await query;

      if (error) throw error;
      setTickets((data as unknown as SupportTicket[]) || []);
      setTotalCount(count || 0);
    } catch (error) {
      console.error('Error fetching tickets:', error);
      toast({ title: 'Error', description: 'Failed to fetch tickets', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [user?.id, filterStatus, filterPriority, filterCategory, filterSource, filterTeam, filterEnv, filterSearch, toast]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const createTicket = useCallback(async (ticketData: Partial<SupportTicket>) => {
    if (!user?.id) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('support_tickets')
      .insert({
        user_id: user.id,
        reporter_email: user.email || '',
        title: ticketData.title || '',
        description: ticketData.description || '',
        issue_type: ticketData.issue_type || 'Bug',
        priority: ticketData.priority || 'Medium',
        status: 'Open',
        category: ticketData.category || 'technical_issue',
        source: ticketData.source || 'portal',
        application: ticketData.application,
        environment: ticketData.environment || 'production',
        assigned_team: ticketData.assigned_team,
        lovable_module: ticketData.lovable_module,
        diagnostic_data: ticketData.diagnostic_data,
        ai_classification: ticketData.ai_classification,
      } as any)
      .select()
      .single();

    if (error) throw error;

    // Log audit
    await supabase.from('support_audit_log').insert({
      ticket_id: (data as any).id,
      action: 'ticket_created',
      new_value: 'Open',
      performed_by: user.id,
    } as any);

    await fetchTickets();
    return data as unknown as SupportTicket;
  }, [user?.id, user?.email, fetchTickets]);

  const updateTicket = useCallback(async (id: string, updates: Partial<SupportTicket>) => {
    if (!user?.id) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('support_tickets')
      .update({ ...updates, updated_at: new Date().toISOString() } as any)
      .eq('id', id);

    if (error) throw error;

    // Log audit for status changes
    if (updates.status) {
      await supabase.from('support_audit_log').insert({
        ticket_id: id,
        action: 'status_changed',
        field_changed: 'status',
        new_value: updates.status,
        performed_by: user.id,
      } as any);
    }

    await fetchTickets();
  }, [user?.id, fetchTickets]);

  const getTicketStats = useCallback(() => {
    const open = tickets.filter(t => t.status === 'Open').length;
    const inProgress = tickets.filter(t => t.status === 'In Progress').length;
    const resolved = tickets.filter(t => t.status === 'Resolved').length;
    const escalated = tickets.filter(t => t.status === 'Escalated').length;
    const critical = tickets.filter(t => t.priority === 'Highest' || t.priority === 'critical').length;

    return { open, inProgress, resolved, escalated, critical, total: tickets.length };
  }, [tickets]);

  return {
    tickets,
    loading,
    totalCount,
    createTicket,
    updateTicket,
    refreshTickets: fetchTickets,
    getTicketStats,
  };
};
