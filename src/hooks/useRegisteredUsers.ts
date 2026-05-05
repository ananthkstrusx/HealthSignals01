import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { UserRole } from "@/types/roles";

export interface RegisteredUser {
  id: string;
  contact_email: string;
  role: string;
  first_name: string | null;
  last_name: string | null;
  full_name: string;
  contact_phone: string | null;
}

export const useRegisteredUsers = (roleFilter?: UserRole | UserRole[]) => {
  const { data: users, isLoading, error } = useQuery({
    queryKey: ["registered-users", roleFilter],
    queryFn: async () => {
      // Fetch users from user_roles table, optionally filtered by role
      let query = supabase
        .from("user_roles")
        .select("user_id, role");
      
      if (roleFilter) {
        if (Array.isArray(roleFilter)) {
          query = query.in("role", roleFilter);
        } else {
          query = query.eq("role", roleFilter);
        }
      }

      const { data: userRolesData, error: rolesError } = await query;

      if (rolesError) throw rolesError;

      if (!userRolesData || userRolesData.length === 0) {
        return [];
      }

      // Get unique user IDs
      const userIds = [...new Set(userRolesData.map(ur => ur.user_id))];

      // Fetch profiles for these users
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("id, contact_email, first_name, last_name, contact_phone")
        .in("id", userIds);

      if (profilesError) throw profilesError;

      // Combine user roles with profile data
      const users: RegisteredUser[] = (profilesData || []).map(profile => {
        const userRole = userRolesData.find(ur => ur.user_id === profile.id);
        const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.contact_email || 'Unknown User';
        
        return {
          id: profile.id,
          contact_email: profile.contact_email || "",
          role: userRole?.role || "unknown",
          first_name: profile.first_name,
          last_name: profile.last_name,
          full_name: fullName,
          contact_phone: profile.contact_phone,
        };
      });

      return users;
    },
  });

  return {
    users: users || [],
    isLoading,
    error,
  };
};
