
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface LiverRiskHistoryEntry {
  id: string;
  user_id: string;
  assessment_date: string;
  risk_score: number;
  risk_level?: string;
  confidence_score?: number;
  recommendations?: string[];
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  bmi?: number;
  diabetes_mellitus?: boolean;
  dyslipidemia?: boolean;
  hypertension?: boolean;
  fatty_liver_disease?: boolean;
  liver_disease_history?: boolean;
  alcohol_consumption?: string;
  alt?: number;
  ast?: number;
  alkaline_phosphatase?: number;
  total_bilirubin?: number;
  albumin?: number;
  total_protein?: number;
  total_cholesterol?: number;
  ldl_cholesterol?: number;
  platelet_count?: number;
  created_at: string;
  updated_at: string;
}

export function useLiverRiskHistory() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [history, setHistory] = useState<LiverRiskHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchHistory = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('liver_risk_history')
        .select('*')
        .eq('user_id', user.id)
        .order('assessment_date', { ascending: false })
        .limit(10); // Get last 10 entries

      if (error) {
        console.error('Error fetching liver risk history:', error);
        toast({
          title: "Error",
          description: "Failed to load liver risk history",
          variant: "destructive"
        });
        return;
      }

      setHistory(data || []);
    } catch (error) {
      console.error('Error fetching liver risk history:', error);
      toast({
        title: "Error",
        description: "Failed to load liver risk history",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const addHistoryEntry = async (entry: Omit<LiverRiskHistoryEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive"
      });
      return { success: false };
    }

    try {
      const { data, error } = await supabase
        .from('liver_risk_history')
        .insert({
          user_id: user.id,
          ...entry
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding liver risk history entry:', error);
        toast({
          title: "Error",
          description: "Failed to save liver risk assessment",
          variant: "destructive"
        });
        return { success: false };
      }

      // Refresh the history
      await fetchHistory();
      
      toast({
        title: "Success",
        description: "Liver risk assessment saved successfully",
        variant: "default"
      });

      return { success: true, data };
    } catch (error) {
      console.error('Error adding liver risk history entry:', error);
      toast({
        title: "Error",
        description: "Failed to save liver risk assessment",
        variant: "destructive"
      });
      return { success: false };
    }
  };

  const getRecentEntries = (count: number = 3) => {
    return history.slice(0, count);
  };

  const getLatestEntry = () => {
    return history.length > 0 ? history[0] : null;
  };

  useEffect(() => {
    fetchHistory();
  }, [user?.id]);

  return {
    history,
    isLoading,
    fetchHistory,
    addHistoryEntry,
    getRecentEntries,
    getLatestEntry
  };
}
