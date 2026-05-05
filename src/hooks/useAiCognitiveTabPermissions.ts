
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface TabPermission {
  tab_id: string;
  tab_name: string;
  granted: boolean;
}

export function useAiCognitiveTabPermissions() {
  const { user } = useAuth();
  const [allowedTabs, setAllowedTabs] = useState<TabPermission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTabPermissions = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        // SECURITY FIX: Get user's role from user_roles table
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .single();

        if (!roleData) {
          setLoading(false);
          return;
        }

        // Define all cognitive assessment tabs
        const allTabs = [
          { tab_id: 'assessment', tab_name: 'Take Assessment', granted: true },
          { tab_id: 'results', tab_name: 'Latest Results', granted: true },
          { tab_id: 'history', tab_name: 'Assessment History', granted: true },
          { tab_id: 'agentic', tab_name: 'Agentic Analysis', granted: true },
          { tab_id: 'ml-training', tab_name: 'ML Training', granted: true }
        ];

        // Super users and org admins get all permissions
        if (roleData.role === 'super_user' || roleData.role === 'org_admin') {
          setAllowedTabs(allTabs);
        } else {
          // For other roles, check specific permissions or apply defaults
          try {
            const { data: permissions, error } = await supabase
              .from('ai_service_tab_permissions')
              .select('tab_id, tab_name, granted')
              .eq('role', roleData.role)
              .eq('service_module', 'ai-cognitive');

            if (error) {
              console.error('Error fetching tab permissions:', error);
              // Default to basic tabs for regular users
              setAllowedTabs(allTabs.filter(tab => 
                ['assessment', 'results', 'history', 'agentic'].includes(tab.tab_id)
              ));
            } else {
              // Use fetched permissions or defaults
              const permissionsMap = new Map(permissions?.map(p => [p.tab_id, p]) || []);
              const finalTabs = allTabs.map(tab => {
                const permission = permissionsMap.get(tab.tab_id);
                return permission || tab;
              });
              setAllowedTabs(finalTabs.filter(tab => tab.granted));
            }
          } catch (permError) {
            console.error('Permission check failed:', permError);
            // Default permissions for regular users
            setAllowedTabs(allTabs.filter(tab => 
              ['assessment', 'results', 'history', 'agentic'].includes(tab.tab_id)
            ));
          }
        }
      } catch (error) {
        console.error('Error in fetchTabPermissions:', error);
        // Default basic permissions
        setAllowedTabs([
          { tab_id: 'assessment', tab_name: 'Take Assessment', granted: true },
          { tab_id: 'results', tab_name: 'Latest Results', granted: true },
          { tab_id: 'history', tab_name: 'Assessment History', granted: true },
          { tab_id: 'agentic', tab_name: 'Agentic Analysis', granted: true }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchTabPermissions();
  }, [user?.id]);

  const hasTabPermission = (tabId: string): boolean => {
    const permission = allowedTabs.find(tab => tab.tab_id === tabId);
    return permission?.granted || false;
  };

  return {
    allowedTabs: allowedTabs.filter(tab => tab.granted),
    loading,
    hasTabPermission
  };
}
