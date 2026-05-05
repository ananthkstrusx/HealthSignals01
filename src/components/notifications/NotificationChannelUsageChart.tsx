
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, Legend,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Zap, MessageCircle, Mail } from "lucide-react";

const channelLabels: Record<string, { label: string, color: string, icon: React.ReactNode }> = {
  whatsapp: { label: "WhatsApp", color: "#25D366", icon: <MessageCircle className="h-4 w-4 text-[#25D366]" /> },
  sms: { label: "SMS", color: "#6366f1", icon: <Zap className="h-4 w-4 text-indigo-500" /> },
  email: { label: "Email", color: "#0ea5e9", icon: <Mail className="h-4 w-4 text-sky-500" /> }
};

const NotificationChannelUsageChart: React.FC = () => {
  const { user } = useAuth();
  // Get org id
  const { data: orgId } = useQuery({
    queryKey: ["my_org_id", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("organization_id").eq("id", user.id).maybeSingle();
      return data?.organization_id || null;
    }
  });

  // Fetch channel usage data for past 14 days
  const { data = [], isLoading } = useQuery({
    queryKey: ["notification_channel_usage", orgId],
    enabled: !!orgId,
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 13);
      const { data } = await supabase
        .from("notification_channel_usage")
        .select("*")
        .eq("organization_id", orgId)
        .gte("usage_date", since.toISOString().slice(0, 10))
        .order("usage_date");
      // Build data per day per channel
      const usageByDay: Record<string, Record<string, number>> = {};
      for (const usage of data || []) {
        if (!usageByDay[usage.usage_date]) usageByDay[usage.usage_date] = {};
        usageByDay[usage.usage_date][usage.channel] = usage.count || 0;
      }
      // Return as array in ascending order
      return Array.from({ length: 14 }, (_, i) => {
        const date = new Date(since);
        date.setDate(since.getDate() + i);
        const day = date.toISOString().slice(0, 10);
        const entry = usageByDay[day] || {};
        return {
          date: day.slice(5), // mm-dd
          ...(Object.fromEntries(Object.keys(channelLabels).map(ch => [ch, entry[ch] || 0])))
        };
      });
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Channel Usage Trend{" "}
          <span className="ml-2 text-xs font-normal text-muted-foreground">(14 days)</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2 mb-4">
          {Object.entries(channelLabels).map(([key, { label, color, icon }]) => (
            <Badge key={key} style={{ background: color + "22", color }} className="flex gap-1 items-center px-2 py-1">
              {icon}
              <span className="ml-1">{label}</span>
            </Badge>
          ))}
        </div>
        {isLoading ? (
          <div className="h-56 flex items-center justify-center text-muted-foreground">Loading usage...</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="whatsapp" stackId="a" fill={channelLabels.whatsapp.color} name="WhatsApp" />
              <Bar dataKey="sms" stackId="a" fill={channelLabels.sms.color} name="SMS" />
              <Bar dataKey="email" stackId="a" fill={channelLabels.email.color} name="Email" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default NotificationChannelUsageChart;
