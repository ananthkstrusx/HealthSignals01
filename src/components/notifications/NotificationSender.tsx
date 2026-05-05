
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectItem, SelectContent, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";

const notificationTypes = [
  { value: "appointment_reminder", label: "Appointment Reminder" },
  { value: "medication_reminder", label: "Medication Reminder" },
  { value: "test_result_update", label: "Test Result Update" },
];

const channels = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "email", label: "Email" },
];

const NotificationSender: React.FC = () => {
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

  const { data: templates = [] } = useQuery({
    queryKey: ["notification_templates", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      const sb: any = supabase;
      const { data } = await sb
        .from("notification_templates")
        .select("*")
        .eq("organization_id", orgId)
        .eq("is_active", true);
      return (data as any[]) || [];
    }
  });

  const [type, setType] = useState("appointment_reminder");
  const [channel, setChannel] = useState("whatsapp");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "fail">("idle");

  React.useEffect(() => {
    if (templateId && templateId !== "no_template" && templates.length > 0) {
      const tpl = templates.find((t: any) => t.id === templateId);
      if (tpl) {
        setSubject(tpl.subject || "");
        setMessage(tpl.body || tpl.content || "");
        setType(tpl.template_type || tpl.category || "appointment_reminder");
        setChannel(tpl.channel);
      }
    }
  }, [templateId, templates]);

  // New: Persist channel usage
  const updateChannelUsage = async (orgId: string, channel: string) => {
    const today = new Date().toISOString().slice(0, 10);
    // Try update, if not exists, insert
    const { data: usage, error } = await supabase
      .from("notification_channel_usage")
      .select("id, count")
      .eq("organization_id", orgId)
      .eq("channel", channel)
      .eq("usage_date", today)
      .maybeSingle();
    if (usage) {
      await supabase.from("notification_channel_usage").update({
        count: (usage.count || 0) + 1,
        updated_at: new Date().toISOString(),
      }).eq("id", usage.id);
    } else {
      await supabase.from("notification_channel_usage").insert([{
        organization_id: orgId,
        channel,
        usage_date: today,
        count: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }]);
    }
  };

  const sendNotification = useMutation({
    mutationFn: async () => {
      setStatus("sending");
      if (!orgId) throw new Error("No org selected");
      const insertObj = {
        organization_id: orgId,
        notification_type: type,
        channel,
        subject,
        message,
        status: "pending",
        template_id: templateId === "no_template" ? null : templateId,
        created_by: user.id,
        scheduled_at: new Date(),
      };
      const sb: any = supabase;
      const { error } = await sb.from("organization_notifications").insert([insertObj]);
      if (error) throw error;
      // update channel usage count
      await updateChannelUsage(orgId, channel);
      setStatus("done");
      setTimeout(() => setStatus("idle"), 1600);
      queryClient.invalidateQueries({ queryKey: ["organization_notifications", orgId] });
      queryClient.invalidateQueries({ queryKey: ["notification_channel_usage", orgId] });
    },
    onError: () => setStatus("fail"),
  });

  return (
    <form
      className="flex flex-col md:flex-row gap-6"
      onSubmit={e => {
        e.preventDefault();
        sendNotification.mutateAsync();
      }}
    >
      <div className="w-full md:w-1/2 flex flex-col gap-3">
        <Select value={templateId ?? "no_template"} onValueChange={val => setTemplateId(val === "no_template" ? null : val)}>
          <SelectTrigger>
            <SelectValue placeholder="Pick a Template (optional)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="no_template">No Template</SelectItem>
            {templates
              .filter((t: any) => t.id && String(t.id)?.trim() !== "")
              .map((t: any) => (
                <SelectItem key={t.id} value={String(t.id)}>
                  {t.name} ({t.channel})
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger>
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            {notificationTypes.map(opt => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={channel} onValueChange={setChannel}>
          <SelectTrigger>
            <SelectValue placeholder="Channel" />
          </SelectTrigger>
          <SelectContent>
            {channels.map(opt => (
              <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject (optional)" />
        <Textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Body / Message" rows={3} />
      </div>
      <div className="flex flex-col justify-center gap-3">
        <Button
          type="submit"
          disabled={sendNotification.isPending || status === "done"}
        >
          {status === "sending"
            ? "Sending..."
            : status === "done"
            ? "Sent!"
            : "Send Notification"}
        </Button>
        {status === "fail" && (
          <span className="text-red-600 text-xs">Failed to queue notification</span>
        )}
      </div>
    </form>
  );
};

export default NotificationSender;
