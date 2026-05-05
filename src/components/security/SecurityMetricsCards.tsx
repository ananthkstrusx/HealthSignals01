import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Lock, AlertTriangle, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface SecurityMetrics {
  totalEvents24h: number;
  rateLimitBlocks24h: number;
  corsRejections24h: number;
  suspiciousActivity24h: number;
}

export default function SecurityMetricsCards() {
  const [metrics, setMetrics] = useState<SecurityMetrics>({
    totalEvents24h: 0,
    rateLimitBlocks24h: 0,
    corsRejections24h: 0,
    suspiciousActivity24h: 0,
  });

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchMetrics = async () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    try {
      // Fetch auth attempts (rate limiting)
      const { count: authCount } = await supabase
        .from("auth_attempts")
        .select("*", { count: "exact", head: true })
        .eq("status", "failed")
        .gte("created_at", yesterday.toISOString());

      // Fetch security events
      const { data: securityEvents } = await supabase
        .from("security_audit_log")
        .select("action")
        .gte("created_at", yesterday.toISOString());

      const corsRejections = securityEvents?.filter(
        (e) => e.action === "cors_rejected"
      ).length || 0;

      const suspiciousActivity = securityEvents?.filter((e) =>
        ["suspicious_login", "anomaly_detected", "unauthorized_access"].includes(
          e.action
        )
      ).length || 0;

      setMetrics({
        totalEvents24h: securityEvents?.length || 0,
        rateLimitBlocks24h: authCount || 0,
        corsRejections24h: corsRejections,
        suspiciousActivity24h: suspiciousActivity,
      });
    } catch (error) {
      console.error("Error fetching security metrics:", error);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Events (24h)</CardTitle>
          <Shield className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.totalEvents24h}</div>
          <p className="text-xs text-muted-foreground">Security events logged</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Rate Limit Blocks</CardTitle>
          <Lock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.rateLimitBlocks24h}</div>
          <p className="text-xs text-muted-foreground">Failed auth attempts blocked</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">CORS Rejections</CardTitle>
          <AlertTriangle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.corsRejections24h}</div>
          <p className="text-xs text-muted-foreground">Unrecognized origins blocked</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Suspicious Activity</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.suspiciousActivity24h}</div>
          <p className="text-xs text-muted-foreground">Anomalies detected</p>
        </CardContent>
      </Card>
    </div>
  );
}
