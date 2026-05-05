import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

export interface TenantUser {
  id: string;
  first_name: string | null;
  last_name: string | null;
  contact_email: string | null;
  organization_id: string | null;
  organization_name: string | null;
  roles: string[];
}

export const useTenantUsers = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [transferring, setTransferring] = useState(false);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['tenant-users-all'],
    queryFn: async () => {
      // Fetch all profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email, organization_id');

      if (profilesError) throw profilesError;

      // Fetch all user roles
      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Fetch all organizations for name lookup
      const { data: orgsData, error: orgsError } = await supabase
        .from('organizations')
        .select('id, name');

      if (orgsError) throw orgsError;

      const orgMap = new Map(orgsData?.map(o => [o.id, o.name]) || []);
      const roleMap = new Map<string, string[]>();
      rolesData?.forEach(r => {
        const existing = roleMap.get(r.user_id) || [];
        existing.push(r.role);
        roleMap.set(r.user_id, existing);
      });

      return (profiles || []).map(p => ({
        id: p.id,
        first_name: p.first_name,
        last_name: p.last_name,
        contact_email: p.contact_email,
        organization_id: p.organization_id,
        organization_name: p.organization_id ? orgMap.get(p.organization_id) || null : null,
        roles: roleMap.get(p.id) || [],
      })) as TenantUser[];
    },
  });

  const transferUsers = async (userIds: string[], targetOrgId: string | null) => {
    setTransferring(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ organization_id: targetOrgId })
        .in('id', userIds);

      if (error) throw error;

      console.info('[TenantUserManager] Transferred users', {
        userIds,
        targetOrgId,
        count: userIds.length,
        timestamp: new Date().toISOString(),
      });

      await queryClient.invalidateQueries({ queryKey: ['tenant-users-all'] });

      toast({
        title: 'Transfer Complete',
        description: `${userIds.length} user(s) transferred successfully.`,
      });

      return true;
    } catch (error: any) {
      toast({
        title: 'Transfer Failed',
        description: error.message,
        variant: 'destructive',
      });
      return false;
    } finally {
      setTransferring(false);
    }
  };

  return { users, isLoading, transferring, transferUsers };
};
