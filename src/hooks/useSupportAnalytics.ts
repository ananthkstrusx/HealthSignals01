import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface SupportMetrics {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  escalatedTickets: number;
  criticalTickets: number;
  avgResolutionHours: number;
  slaComplianceRate: number;
  ticketsByCategory: Record<string, number>;
  ticketsByPriority: Record<string, number>;
  ticketsByTeam: Record<string, number>;
  ticketsByStatus: Record<string, number>;
  recentTrend: Array<{ date: string; count: number }>;
}

export const useSupportAnalytics = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<SupportMetrics | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchMetrics = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const { data: tickets, error } = await supabase
        .from('support_tickets')
        .select('*');

      if (error) throw error;

      const allTickets = (tickets || []) as any[];
      const now = new Date();

      const openTickets = allTickets.filter(t => t.status === 'Open').length;
      const inProgressTickets = allTickets.filter(t => t.status === 'In Progress').length;
      const resolvedTickets = allTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length;
      const escalatedTickets = allTickets.filter(t => t.status === 'Escalated').length;
      const criticalTickets = allTickets.filter(t => t.priority === 'Highest' || t.priority === 'critical').length;

      // Average resolution time
      const resolvedWithTime = allTickets.filter(t => t.resolved_at);
      const avgResolutionHours = resolvedWithTime.length > 0
        ? resolvedWithTime.reduce((sum, t) => {
            const created = new Date(t.created_at).getTime();
            const resolved = new Date(t.resolved_at).getTime();
            return sum + (resolved - created) / (1000 * 60 * 60);
          }, 0) / resolvedWithTime.length
        : 0;

      // SLA compliance
      const withSla = allTickets.filter(t => t.sla_deadline);
      const slaCompliant = withSla.filter(t => {
        if (t.resolved_at) return new Date(t.resolved_at) <= new Date(t.sla_deadline);
        if (t.status === 'Open' || t.status === 'In Progress') return now <= new Date(t.sla_deadline);
        return true;
      }).length;
      const slaComplianceRate = withSla.length > 0 ? (slaCompliant / withSla.length) * 100 : 100;

      // Breakdowns
      const ticketsByCategory: Record<string, number> = {};
      const ticketsByPriority: Record<string, number> = {};
      const ticketsByTeam: Record<string, number> = {};
      const ticketsByStatus: Record<string, number> = {};

      allTickets.forEach(t => {
        ticketsByCategory[t.category || 'uncategorized'] = (ticketsByCategory[t.category || 'uncategorized'] || 0) + 1;
        ticketsByPriority[t.priority || 'Medium'] = (ticketsByPriority[t.priority || 'Medium'] || 0) + 1;
        ticketsByTeam[t.assigned_team || 'unassigned'] = (ticketsByTeam[t.assigned_team || 'unassigned'] || 0) + 1;
        ticketsByStatus[t.status || 'Open'] = (ticketsByStatus[t.status || 'Open'] || 0) + 1;
      });

      // Recent 7-day trend
      const recentTrend: Array<{ date: string; count: number }> = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const count = allTickets.filter(t => t.created_at.startsWith(dateStr)).length;
        recentTrend.push({ date: dateStr, count });
      }

      setMetrics({
        totalTickets: allTickets.length,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        escalatedTickets,
        criticalTickets,
        avgResolutionHours: Math.round(avgResolutionHours * 10) / 10,
        slaComplianceRate: Math.round(slaComplianceRate * 10) / 10,
        ticketsByCategory,
        ticketsByPriority,
        ticketsByTeam,
        ticketsByStatus,
        recentTrend,
      });
    } catch (error) {
      console.error('Error fetching support analytics:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  return { metrics, loading, refreshMetrics: fetchMetrics };
};
