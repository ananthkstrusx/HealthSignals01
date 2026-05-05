import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { UserRole } from "@/types/roles";

export interface MedicalTeamMember {
  id: string;
  contact_email: string;
  role: UserRole;
  first_name: string | null;
  last_name: string | null;
  full_name: string;
  contact_phone: string | null;
}

export const useMedicalTeamMembers = () => {
  const { data: teamMembers, isLoading, error } = useQuery({
    queryKey: ["medical-team-members"],
    queryFn: async () => {
      // Fetch users with physician, nurse, or pa_admin roles
      const { data: userRolesData, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("role", ["physician", "nurse", "pa_admin", "medical_provider"]);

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
      const members: MedicalTeamMember[] = (profilesData || []).map(profile => {
        const userRole = userRolesData.find(ur => ur.user_id === profile.id);
        const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.contact_email || 'Unknown';
        
        return {
          id: profile.id,
          contact_email: profile.contact_email || "",
          role: (userRole?.role || "unknown") as UserRole,
          first_name: profile.first_name,
          last_name: profile.last_name,
          full_name: fullName,
          contact_phone: profile.contact_phone,
        };
      });

      return members;
    },
  });

  return {
    teamMembers: teamMembers || [],
    isLoading,
    error,
  };
};
