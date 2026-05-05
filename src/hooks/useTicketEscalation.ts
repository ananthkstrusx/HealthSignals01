import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const ESCALATION_LABELS = ['Level 1 - Support', 'Level 2 - Technical', 'Level 3 - Engineering', 'Level 4 - Leadership'];

export const useTicketEscalation = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const escalateTicket = useCallback(async (ticketId: string, currentLevel: number, reason: string) => {
    if (!user?.id) return;
    const newLevel = Math.min(currentLevel + 1, 3);

    try {
      // Update ticket
      await supabase
        .from('support_tickets')
        .update({ escalation_level: newLevel, status: 'Escalated', updated_at: new Date().toISOString() } as any)
        .eq('id', ticketId);

      // Log escalation
      await supabase.from('ticket_escalation_log').insert({
        ticket_id: ticketId,
        from_level: currentLevel,
        to_level: newLevel,
        reason,
        escalated_by: user.id,
        auto_escalated: false,
      } as any);

      // Audit log
      await supabase.from('support_audit_log').insert({
        ticket_id: ticketId,
        action: 'escalated',
        field_changed: 'escalation_level',
        old_value: String(currentLevel),
        new_value: String(newLevel),
        performed_by: user.id,
        metadata: { reason },
      } as any);

      toast({ title: 'Escalated', description: `Ticket escalated to ${ESCALATION_LABELS[newLevel]}` });
    } catch (error) {
      console.error('Escalation error:', error);
      toast({ title: 'Error', description: 'Failed to escalate ticket', variant: 'destructive' });
    }
  }, [user?.id, toast]);

  const getEscalationHistory = useCallback(async (ticketId: string) => {
    const { data, error } = await supabase
      .from('ticket_escalation_log')
      .select('*')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching escalation history:', error);
      return [];
    }
    return data || [];
  }, []);

  return { escalateTicket, getEscalationHistory, ESCALATION_LABELS };
};
