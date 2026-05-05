import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';

export interface NurseIncidentReport {
  id: string;
  senior_id: string;
  reported_by: string;
  reporter_name: string;
  incident_type: 'fall' | 'fever' | 'confusion' | 'medication' | 'behavioral' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'new' | 'reported' | 'in_progress' | 'resolved';
  description: string;
  immediate_action_taken?: string;
  incident_time: string;
  reported_at: string;
  resolved_at?: string;
  resolved_by?: string;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

// Validation schema for incident reports
const incidentReportSchema = z.object({
  senior_id: z.string().uuid('Invalid senior ID'),
  incident_type: z.enum(['fall', 'fever', 'confusion', 'medication', 'behavioral', 'other']),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  status: z.enum(['new', 'reported', 'in_progress', 'resolved']),
  description: z.string()
    .trim()
    .min(1, 'Description is required')
    .max(2000, 'Description must be less than 2000 characters'),
  immediate_action_taken: z.string()
    .max(2000, 'Action description must be less than 2000 characters')
    .optional(),
  incident_time: z.string(),
});

export const useNurseIncidentReports = (seniorId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [incidents, setIncidents] = useState<NurseIncidentReport[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchIncidents = async () => {
    if (!seniorId) {
      setIncidents([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('nurse_incident_reports')
        .select('*')
        .eq('senior_id', seniorId)
        .order('incident_time', { ascending: false })
        .limit(50);

      if (error) throw error;
      setIncidents((data || []) as NurseIncidentReport[]);
    } catch (error: any) {
      console.error('Error fetching incident reports:', error);
      toast({
        title: 'Error',
        description: 'Failed to load incident reports',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addIncident = async (incident: Omit<NurseIncidentReport, 'id' | 'reported_by' | 'reporter_name' | 'reported_at' | 'created_at' | 'updated_at'>) => {
    if (!user) {
      toast({
        title: 'Error',
        description: 'You must be logged in to create an incident report',
        variant: 'destructive',
      });
      return null;
    }

    try {
      // Validate input data
      incidentReportSchema.parse(incident);

      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name, contact_email')
        .eq('id', user.id)
        .single();

      const reporterName = profile 
        ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || profile.contact_email || user.email || 'Unknown'
        : user.email || 'Unknown';

      const { data, error } = await supabase
        .from('nurse_incident_reports')
        .insert({
          ...incident,
          description: incident.description.trim(),
          immediate_action_taken: incident.immediate_action_taken?.trim(),
          reported_by: user.id,
          reporter_name: reporterName,
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Incident report created successfully',
      });

      await fetchIncidents();
      return data;
    } catch (error: any) {
      console.error('Error adding incident report:', error);
      
      if (error instanceof z.ZodError) {
        toast({
          title: 'Validation Error',
          description: error.errors[0]?.message || 'Invalid input data',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Error',
          description: error.message || 'Failed to create incident report',
          variant: 'destructive',
        });
      }
      return null;
    }
  };

  const updateIncident = async (id: string, updates: Partial<NurseIncidentReport>) => {
    try {
      const { data, error } = await supabase
        .from('nurse_incident_reports')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Incident report updated successfully',
      });

      await fetchIncidents();
      return data;
    } catch (error: any) {
      console.error('Error updating incident report:', error);
      toast({
        title: 'Error',
        description: 'Failed to update incident report',
        variant: 'destructive',
      });
      return null;
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, [seniorId]);

  return {
    incidents,
    loading,
    addIncident,
    updateIncident,
    refetch: fetchIncidents,
  };
};
