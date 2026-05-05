import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface FamilyMember {
  id: string;
  senior_id: string;
  family_member_name: string;
  relationship: string;
  contact_phone: string | null;
  contact_email: string | null;
  is_primary_contact: boolean;
  can_receive_alerts: boolean;
  created_at: string;
  updated_at: string;
}

export const useSeniorFamilyMembers = (seniorId: string | null) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: familyMembers, isLoading, error } = useQuery({
    queryKey: ["family-members", seniorId],
    queryFn: async () => {
      if (!seniorId) return [];
      
      const { data, error } = await supabase
        .from("senior_family_members" as any)
        .select("*")
        .eq("senior_id", seniorId)
        .order("is_primary_contact", { ascending: false })
        .order("created_at", { ascending: true });

      if (error) throw error;
      return data as unknown as FamilyMember[];
    },
    enabled: !!seniorId,
  });

  const addFamilyMember = useMutation({
    mutationFn: async (memberData: Omit<FamilyMember, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("senior_family_members" as any)
        .insert(memberData as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["family-members", seniorId] });
      toast({
        title: "Success",
        description: "Family member added successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to add family member: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const updateFamilyMember = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FamilyMember> & { id: string }) => {
      const { data, error } = await supabase
        .from("senior_family_members" as any)
        .update(updates as any)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["family-members", seniorId] });
      toast({
        title: "Success",
        description: "Family member updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update family member: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const deleteFamilyMember = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase
        .from("senior_family_members" as any)
        .delete()
        .eq("id", memberId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["family-members", seniorId] });
      toast({
        title: "Success",
        description: "Family member removed successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to remove family member: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  return {
    familyMembers: familyMembers || [],
    isLoading,
    error,
    addFamilyMember: addFamilyMember.mutate,
    updateFamilyMember: updateFamilyMember.mutate,
    deleteFamilyMember: deleteFamilyMember.mutate,
  };
};
