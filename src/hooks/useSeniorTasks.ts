import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { startOfToday, endOfToday } from "date-fns";

export interface SeniorTask {
  id: string;
  senior_id: string;
  task_type: "appointment" | "medication" | "activity" | "assessment";
  title: string;
  description: string | null;
  scheduled_time: string;
  completed: boolean;
  completed_at: string | null;
  assigned_by: string | null;
  created_at: string;
  updated_at: string;
}

export const useSeniorTasks = (seniorId: string | null, todayOnly: boolean = false) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tasks, isLoading, error } = useQuery({
    queryKey: ["senior-tasks", seniorId, todayOnly],
    queryFn: async () => {
      if (!seniorId) return [];
      
      let query = supabase
        .from("senior_care_tasks" as any)
        .select("*")
        .eq("senior_id", seniorId);

      if (todayOnly) {
        const today = startOfToday();
        const endToday = endOfToday();
        query = query
          .gte("scheduled_time", today.toISOString())
          .lte("scheduled_time", endToday.toISOString());
      }

      query = query.order("scheduled_time", { ascending: true });

      const { data, error } = await query;

      if (error) throw error;
      return data as unknown as SeniorTask[];
    },
    enabled: !!seniorId,
  });

  const addTask = useMutation({
    mutationFn: async (taskData: Omit<SeniorTask, "id" | "created_at" | "updated_at" | "completed" | "completed_at">) => {
      const { data, error } = await supabase
        .from("senior_care_tasks" as any)
        .insert(taskData as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["senior-tasks", seniorId] });
      toast({
        title: "Success",
        description: "Task added successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to add task: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const updateTask = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<SeniorTask> & { id: string }) => {
      const { data, error } = await supabase
        .from("senior_care_tasks" as any)
        .update(updates as any)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["senior-tasks", seniorId] });
      toast({
        title: "Success",
        description: "Task updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update task: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const completeTask = useMutation({
    mutationFn: async (taskId: string) => {
      const { data, error } = await supabase
        .from("senior_care_tasks" as any)
        .update({ 
          completed: true, 
          completed_at: new Date().toISOString() 
        } as any)
        .eq("id", taskId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["senior-tasks", seniorId] });
      toast({
        title: "Success",
        description: "Task marked as complete",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to complete task: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const deleteTask = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase
        .from("senior_care_tasks" as any)
        .delete()
        .eq("id", taskId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["senior-tasks", seniorId] });
      toast({
        title: "Success",
        description: "Task deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete task: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  return {
    tasks: tasks || [],
    isLoading,
    error,
    addTask: addTask.mutate,
    updateTask: updateTask.mutate,
    completeTask: completeTask.mutate,
    deleteTask: deleteTask.mutate,
  };
};
