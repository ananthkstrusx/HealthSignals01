
import { useState, useEffect } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";

export const useSidebarPersistence = (initialState: boolean = true) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(initialState);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { user } = useAuth();
  const { toast } = useToast();

  // Load the sidebar state from Supabase
  useEffect(() => {
    const loadSidebarState = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }

      // Immediate fallback from localStorage so sidebar renders fast
      const cacheKey = `sidebar_expanded_${user.id}`;
      const cached = localStorage.getItem(cacheKey);
      if (cached !== null) {
        setIsExpanded(cached === 'true');
        setIsLoading(false); // Render immediately with cached value
      }

      try {
        // 3s timeout for DB query - sidebar should never block on slow DB
        const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000));
        const dbPromise = supabase
          .from('user_sidebar_preferences')
          .select('is_expanded')
          .eq('user_id', user.id)
          .single();

        const result = await Promise.race([dbPromise, timeoutPromise]);

        if (result && 'data' in result) {
          const { data, error } = result;
          if (error) {
            if (error.code === 'PGRST116') {
              await saveSidebarState(initialState);
            } else {
              console.warn('Error loading sidebar preferences:', error);
            }
          } else if (data) {
            setIsExpanded(data.is_expanded);
            localStorage.setItem(cacheKey, String(data.is_expanded));
          }
        } else {
          console.warn('Sidebar preferences query timed out, using fallback');
        }
      } catch (error) {
        console.warn('Error in sidebar preferences loading:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSidebarState();
  }, [user, initialState]);

  // Function to save the sidebar state to Supabase
  const saveSidebarState = async (expanded: boolean) => {
    if (!user) return;

    // Always cache locally regardless of DB result
    if (user) localStorage.setItem(`sidebar_expanded_${user.id}`, String(expanded));

    try {
      const { error } = await supabase
        .from('user_sidebar_preferences')
        .upsert({
          user_id: user.id,
          is_expanded: expanded
        }, {
          onConflict: 'user_id'
        });

      if (error) {
        console.error('Error saving sidebar preferences:', error);
        // Fallback: if unique constraint or conflict occurs, try update instead
        if ((error as any).code === '23505' || (error as any).message?.toLowerCase?.().includes('duplicate')) {
          const { error: updateError } = await supabase
            .from('user_sidebar_preferences')
            .update({ is_expanded: expanded })
            .eq('user_id', user.id);
          if (!updateError) return true;
        }
        // Silently fail - sidebar preference is not critical
        // Don't show error toast for non-critical UI state
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Error in sidebar preferences saving:', error);
      return false;
    }
  };

  // Toggle function with persistence
  const toggleSidebar = async () => {
    const newState = !isExpanded;
    setIsExpanded(newState);
    
    if (user) {
      await saveSidebarState(newState);
    }
  };

  return { isExpanded, toggleSidebar, isLoading };
};
