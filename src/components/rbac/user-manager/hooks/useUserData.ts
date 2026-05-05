
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { UserData, Organization } from '../types';
import { validateRole } from '../types';

export const useUserData = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserData[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    try {
      console.log('Fetching users...');
      
      // Fetch profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, contact_email, first_name, last_name, organization_id, is_active, created_at, updated_at')
        .order('created_at', { ascending: false });
        
      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        throw profilesError;
      }
      
      // Fetch user roles from user_roles table
      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');
      
      if (rolesError) {
        console.error('Error fetching roles:', rolesError);
        throw rolesError;
      }

      console.log("Fetched profiles:", profiles);
      console.log("Fetched roles:", userRoles);
      
      // Combine profiles with roles - use contact_email from profiles
      const mappedUsers = (profiles || []).map(profile => {
        const roleData = userRoles?.find(r => r.user_id === profile.id);
        
        return {
          id: profile.id,
          email: profile.contact_email || '',
          role: validateRole(roleData?.role || 'patient'),
          first_name: profile.first_name || '',
          last_name: profile.last_name || '',
          organization_id: profile.organization_id,
          is_active: profile.is_active ?? true,
          created_at: profile.created_at,
          updated_at: profile.updated_at
        };
      });
      
      console.log("Mapped users:", mappedUsers);
      console.log("Total users count:", mappedUsers.length);
      console.log("Users by organization:", mappedUsers.reduce((acc, user) => {
        const orgId = user.organization_id || 'none';
        acc[orgId] = (acc[orgId] || 0) + 1;
        return acc;
      }, {} as Record<string, number>));
      
      setUsers(mappedUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: 'Error loading users',
        description: 'Could not load user data. Please try again later.',
        variant: 'destructive'
      });
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const fetchOrganizations = useCallback(async () => {
    try {
      console.log('Fetching organizations...');
      const { data, error } = await supabase
        .from('organizations')
        .select('id, name, created_at, updated_at')
        .order('name');
        
      if (error) throw error;
      
      console.log("Fetched organizations:", data);
      setOrganizations(data || []);
    } catch (error) {
      console.error('Error fetching organizations:', error);
      toast({
        title: 'Error loading organizations',
        description: 'Could not load organization data. Please try again later.',
        variant: 'destructive'
      });
      setOrganizations([]);
    }
  }, [toast]);

  return {
    users,
    organizations,
    loading,
    setUsers,
    setOrganizations,
    setLoading,
    fetchUsers,
    fetchOrganizations
  };
};
