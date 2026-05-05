
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableHead, TableHeader, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";

const NotificationList: React.FC = () => {
  const { user } = useAuth();
  const { data: orgId } = useQuery({
    queryKey: ["my_org_id", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("organization_id").eq("id", user.id).maybeSingle();
      return data?.organization_id || null;
    }
  });

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["organization_notifications", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      const sb: any = supabase;
      const { data } = await sb
        .from("organization_notifications")
        .select("*")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false })
        .limit(15);
      return (data as any[]) || [];
    }
  });

  if (isLoading) return <div>Loading notifications...</div>;

  return (
    <div className="mt-6">
      <h2 className="font-semibold mb-2">Recent Notification Logs</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>Channel</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Scheduled</TableHead>
            <TableHead>Sent</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {notifications.map((n: any) => (
            <TableRow key={n.id}>
              <TableCell>{n.notification_type}</TableCell>
              <TableCell>{n.channel}</TableCell>
              <TableCell>{n.subject || "-"}</TableCell>
              <TableCell>
                <span className={n.status === "sent" ? "text-green-600" : n.status === "failed" ? "text-red-500" : "text-gray-600"}>
                  {n.status}
                </span>
              </TableCell>
              <TableCell>{n.scheduled_at ? new Date(n.scheduled_at).toLocaleString() : "-"}</TableCell>
              <TableCell>{n.sent_at ? new Date(n.sent_at).toLocaleString() : "-"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
export default NotificationList;
