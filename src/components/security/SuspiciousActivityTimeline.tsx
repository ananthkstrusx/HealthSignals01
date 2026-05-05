import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { AlertTriangle, Shield, Lock, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface SecurityEvent {
  id: string;
  action: string;
  details: any;
  created_at: string;
  user_id: string | null;
  ip_address: unknown;
  resource_type: string;
}

export default function SuspiciousActivityTimeline() {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSuspiciousActivity();
    const interval = setInterval(fetchSuspiciousActivity, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchSuspiciousActivity = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("security_audit_log")
        .select("*")
        .in("action", [
          "suspicious_login",
          "anomaly_detected",
          "unauthorized_access",
          "rate_limit_exceeded",
          "cors_rejected",
        ])
        .order("created_at", { ascending: false })
        .limit(20);

      setEvents(data || []);
    } catch (error) {
      console.error("Error fetching suspicious activity:", error);
    } finally {
      setLoading(false);
    }
  };

  const getEventIcon = (action: string) => {
    switch (action) {
      case "suspicious_login":
        return <Lock className="h-4 w-4" />;
      case "rate_limit_exceeded":
        return <AlertTriangle className="h-4 w-4" />;
      case "cors_rejected":
        return <Shield className="h-4 w-4" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getSeverityBadge = (details: any) => {
    const severity = details?.severity || "medium";
    switch (severity) {
      case "high":
        return <Badge variant="destructive">{severity}</Badge>;
      case "medium":
        return <Badge variant="default">{severity}</Badge>;
      case "low":
        return <Badge variant="secondary">{severity}</Badge>;
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading timeline...</div>;
  }

  if (events.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No suspicious activity detected recently
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {events.map((event) => (
        <div
          key={event.id}
          className="flex gap-4 p-4 border rounded-lg hover:bg-accent/50 transition-colors"
        >
          <div className="flex-shrink-0 mt-1">
            {getEventIcon(event.action)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h4 className="font-medium truncate">
                {event.action.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
              </h4>
              {getSeverityBadge(event.details)}
            </div>
            <p className="text-sm text-muted-foreground mb-2">
              {format(new Date(event.created_at!), "MMM dd, yyyy HH:mm:ss")}
            </p>
            {event.details && (
              <div className="text-xs bg-muted p-2 rounded">
                <pre className="overflow-x-auto">
                  {JSON.stringify(event.details, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
