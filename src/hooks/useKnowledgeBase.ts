import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface KBArticle {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  author_id: string | null;
  is_published: boolean;
  view_count: number;
  helpful_count: number;
  source_ticket_id: string | null;
  created_at: string;
  updated_at: string;
}

export const useKnowledgeBase = (searchQuery?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [articles, setArticles] = useState<KBArticle[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase.from('support_knowledge_base').select('*');

      if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,content.ilike.%${searchQuery}%`);
      }

      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;
      if (error) throw error;
      setArticles((data as unknown as KBArticle[]) || []);
    } catch (error) {
      console.error('Error fetching KB articles:', error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const createArticle = useCallback(async (article: Partial<KBArticle>) => {
    if (!user?.id) return;
    const { data, error } = await supabase.from('support_knowledge_base').insert({
      title: article.title || '',
      content: article.content || '',
      category: article.category || 'general',
      tags: article.tags || [],
      author_id: user.id,
      is_published: article.is_published ?? false,
      source_ticket_id: article.source_ticket_id,
    } as any).select().single();

    if (error) {
      toast({ title: 'Error', description: 'Failed to create article', variant: 'destructive' });
      throw error;
    }
    await fetchArticles();
    return data as unknown as KBArticle;
  }, [user?.id, toast, fetchArticles]);

  const updateArticle = useCallback(async (id: string, updates: Partial<KBArticle>) => {
    const { error } = await supabase
      .from('support_knowledge_base')
      .update({ ...updates, updated_at: new Date().toISOString() } as any)
      .eq('id', id);

    if (error) {
      toast({ title: 'Error', description: 'Failed to update article', variant: 'destructive' });
      throw error;
    }
    await fetchArticles();
  }, [toast, fetchArticles]);

  return { articles, loading, createArticle, updateArticle, refreshArticles: fetchArticles };
};
