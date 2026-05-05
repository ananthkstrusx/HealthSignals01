import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { Plus } from "lucide-react";

const templateSamples = [
  {
    template_type: "appointment_reminder",
    channel: "whatsapp",
    name: "Appointment Reminder",
    subject: "Upcoming Appointment",
    body: "Dear {{patient_name}}, this is a reminder for your appointment on {{appointment_date}} at {{appointment_time}}.",
  },
  {
    template_type: "medication_reminder",
    channel: "whatsapp",
    name: "Medication Reminder",
    subject: "Medication Time",
    body: "Hello {{patient_name}}, it's time to take your medication: {{medication_details}}.",
  }
];

const NotificationTemplateManager: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: orgId } = useQuery({
    queryKey: ["my_org_id", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("organization_id").eq("id", user.id).maybeSingle();
      return data?.organization_id || null;
    }
  });

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["notification_templates", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      const { data } = await supabase
        .from("notification_templates")
        .select("*")
        .eq("organization_id", orgId);
      return (data as any[]) || [];
    }
  });

  const addTemplate = useMutation({
    mutationFn: async (tpl: any) => {
      const { error } = await supabase
        .from("notification_templates")
        .insert([{ ...tpl, organization_id: orgId }]);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notification_templates", orgId] }),
  });

  const updateTemplate = useMutation({
    mutationFn: async (tpl: any) => {
      if (!tpl?.id) return;
      const { id, ...rest } = tpl;
      const { error } = await supabase.from("notification_templates").update(rest).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notification_templates", orgId] }),
  });

  const [editing, setEditing] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<any | null>(null);

  if (isLoading) return <div>Loading...</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notification Templates</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4">
          <div className="flex gap-2">
            {templateSamples.map((s, i) => (
              <Button
                key={i}
                variant="outline"
                size="sm"
                onClick={() => addTemplate.mutateAsync(s)}
                disabled={addTemplate.isPending}
              >
                <Plus className="w-4 h-4 mr-1" /> Add {s.name} Sample
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          {templates.map((tpl: any) =>
            editing === tpl.id ? (
              <div key={tpl.id} className="border p-3 rounded space-y-2 bg-gray-100">
                <Input value={editValues?.name || ""} onChange={e => setEditValues({ ...editValues, name: e.target.value })} placeholder="Name" />
                <Input value={editValues?.subject || ""} onChange={e => setEditValues({ ...editValues, subject: e.target.value })} placeholder="Subject (optional)" />
                <Textarea value={editValues?.body || editValues?.content || ""} onChange={e => setEditValues({ ...editValues, body: e.target.value })} placeholder="Body" />
                <div className="flex gap-2 mt-2">
                  <Button
                    onClick={() => {
                      if (editValues && tpl) {
                        updateTemplate.mutateAsync({ ...tpl, ...editValues });
                        setEditing(null);
                      }
                    }}
                    disabled={updateTemplate.isPending}
                  >Save</Button>
                  <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div key={tpl.id} className="border p-3 rounded">
                <div className="font-bold">{tpl.name}</div>
                <div className="text-gray-500">{tpl.subject || ""}</div>
                <div className="text-sm">{tpl.body || tpl.content || ""}</div>
                <div className="text-xs text-gray-400 mt-1">{tpl.channel}, {tpl.template_type || tpl.category}</div>
                <Button variant="secondary" size="sm" className="mt-2" onClick={() => { setEditing(tpl.id); setEditValues(tpl); }}>
                  Edit
                </Button>
              </div>
            )
          )}
        </div>
      </CardContent>
    </Card>
  );
};
export default NotificationTemplateManager;
