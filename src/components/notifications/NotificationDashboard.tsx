
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Bell, MailPlus, Mail } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import NotificationChannelUsageChart from "./NotificationChannelUsageChart";

const NotificationDashboard: React.FC = () => {
  const { user } = useAuth();
  const { data: orgId } = useQuery({
    queryKey: ["my_org_id", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("organization_id").eq("id", user.id).maybeSingle();
      return data?.organization_id || null;
    }
  });

  const { data: stats, isLoading } = useQuery({
    queryKey: ["org_notification_stats", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      // Use any-typed supabase for non-generated table
      const sb: any = supabase;
      const countNotifications = async (filters: Record<string, any> = {}): Promise<number> => {
        let query = sb.from("organization_notifications").select("*", { count: "exact", head: true }).eq("organization_id", orgId);
        Object.entries(filters).forEach(([field, value]) => {
          query = query.eq(field, value);
        });
        const { count } = await query;
        return count || 0;
      };
      const [total, sent, failed] = await Promise.all([
        countNotifications(),
        countNotifications({ status: "sent" }),
        countNotifications({ status: "failed" }),
      ]);
      return { total, sent, failed };
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Notifications Overview</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? "Loading..." : (
            <div className="flex items-center gap-12">
              <div className="flex flex-col items-center">
                <Bell className="w-8 h-8 text-primary" />
                <span className="text-xl font-bold">{stats?.total ?? 0}</span>
                <span className="text-gray-500">Total</span>
              </div>
              <div className="flex flex-col items-center">
                <MailPlus className="w-8 h-8 text-green-500" />
                <span className="text-xl font-bold">{stats?.sent ?? 0}</span>
                <span className="text-gray-500">Sent</span>
              </div>
              <div className="flex flex-col items-center">
                <Mail className="w-8 h-8 text-destructive" />
                <span className="text-xl font-bold">{stats?.failed ?? 0}</span>
                <span className="text-gray-500">Failed</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <NotificationChannelUsageChart />
    </div>
  );
};
export default NotificationDashboard;
