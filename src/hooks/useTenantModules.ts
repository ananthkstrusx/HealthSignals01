import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const useTenantModules = () => {
  const { user, hasRole, permissionsLoading } = useAuth();

  const isSuperUser = !permissionsLoading && hasRole('super_user' as any);

  const { data: enabledModules, isLoading } = useQuery({
    queryKey: ['tenant-enabled-modules', user?.id],
    queryFn: async (): Promise<Set<string>> => {
      if (!user) return new Set();

      // Super users see everything
      if (isSuperUser) return new Set();

      // Get user's organization_id
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.organization_id) return new Set();

      // Fetch enabled modules for this org
      const { data: modules, error } = await supabase
        .from('tenant_enabled_modules')
        .select('module_id')
        .eq('organization_id', profile.organization_id);

      if (error) {
        console.error('Error fetching tenant modules:', error);
        return new Set();
      }

      // If no modules configured for this org, show all (no restriction)
      if (!modules || modules.length === 0) return new Set();

      return new Set(modules.map(m => m.module_id));
    },
    enabled: !!user && !permissionsLoading,
    staleTime: 5 * 60 * 1000,
  });

  const shouldFilterByTenant = !isSuperUser && enabledModules && enabledModules.size > 0;

  const isModuleEnabled = (moduleId: string): boolean => {
    if (!shouldFilterByTenant) return true;
    return enabledModules!.has(moduleId);
  };

  return {
    enabledModules: enabledModules ?? new Set<string>(),
    isLoading,
    isSuperUser,
    shouldFilterByTenant: !!shouldFilterByTenant,
    isModuleEnabled,
  };
};
