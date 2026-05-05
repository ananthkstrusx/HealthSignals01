import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface AIClassification {
  category: string;
  priority: string;
  assigned_team: string;
  confidence: number;
  reasoning: string;
}

export interface AITriageResult {
  summary: string;
  probable_causes: string[];
  troubleshooting_steps: string[];
  escalation_recommendation: string;
  can_auto_resolve: boolean;
  auto_resolution_steps?: string[];
}

export interface AIResolutionSuggestion {
  can_auto_resolve: boolean;
  resolution_steps: Array<{
    step: string;
    is_automated: boolean;
    risk_level: string;
  }>;
  estimated_resolution_time: string;
  confidence: number;
}

export const useAITriage = () => {
  const { toast } = useToast();
  const [classifying, setClassifying] = useState(false);
  const [triaging, setTriaging] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  const classifyTicket = useCallback(async (ticket: {
    title: string;
    description: string;
    issue_type?: string;
    lovable_module?: string;
  }): Promise<AIClassification | null> => {
    setClassifying(true);
    try {
      const { data, error } = await supabase.functions.invoke('support-ai-triage', {
        body: { action: 'classify', ticket },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Classification failed');

      return data.result as AIClassification;
    } catch (error: any) {
      console.error('AI Classification error:', error);
      if (error?.message?.includes('429') || error?.status === 429) {
        toast({ title: 'Rate Limited', description: 'AI service is busy. Please try again shortly.', variant: 'destructive' });
      } else if (error?.message?.includes('402') || error?.status === 402) {
        toast({ title: 'Credits Exhausted', description: 'AI credits need to be topped up.', variant: 'destructive' });
      } else {
        toast({ title: 'AI Error', description: 'Could not classify ticket. It will be routed manually.', variant: 'destructive' });
      }
      return null;
    } finally {
      setClassifying(false);
    }
  }, [toast]);

  const triageTicket = useCallback(async (ticket: {
    title: string;
    description: string;
    category?: string;
    priority?: string;
    lovable_module?: string;
    environment?: string;
  }): Promise<AITriageResult | null> => {
    setTriaging(true);
    try {
      const { data, error } = await supabase.functions.invoke('support-ai-triage', {
        body: { action: 'triage', ticket },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Triage failed');

      return data.result as AITriageResult;
    } catch (error) {
      console.error('AI Triage error:', error);
      toast({ title: 'AI Error', description: 'Could not triage ticket.', variant: 'destructive' });
      return null;
    } finally {
      setTriaging(false);
    }
  }, [toast]);

  const suggestResolution = useCallback(async (ticket: {
    title: string;
    description: string;
    category?: string;
  }): Promise<AIResolutionSuggestion | null> => {
    setSuggesting(true);
    try {
      const { data, error } = await supabase.functions.invoke('support-ai-triage', {
        body: { action: 'suggest_resolution', ticket },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Suggestion failed');

      return data.result as AIResolutionSuggestion;
    } catch (error) {
      console.error('AI Resolution error:', error);
      toast({ title: 'AI Error', description: 'Could not suggest resolution.', variant: 'destructive' });
      return null;
    } finally {
      setSuggesting(false);
    }
  }, [toast]);

  return {
    classifyTicket,
    triageTicket,
    suggestResolution,
    classifying,
    triaging,
    suggesting,
  };
};
