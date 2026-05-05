import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, AlertTriangle, Lock, Activity } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import AuthRateLimitChart from "@/components/security/AuthRateLimitChart";
import CorsRejectionsChart from "@/components/security/CorsRejectionsChart";
import SuspiciousActivityTimeline from "@/components/security/SuspiciousActivityTimeline";
import SecurityMetricsCards from "@/components/security/SecurityMetricsCards";
import RecentSecurityEvents from "@/components/security/RecentSecurityEvents";
import AccountLockoutManagement from "@/components/admin/AccountLockoutManagement";

export default function SecurityMonitoring() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Access Denied",
          description: "You must be logged in to access this page.",
          variant: "destructive",
        });
        return;
      }

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .single();

      const adminRoles = ["super_user", "org_admin"];
      if (roles && adminRoles.includes(roles.role)) {
        setIsAdmin(true);
      } else {
        toast({
          title: "Access Denied",
          description: "Admin privileges required to view security monitoring.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error checking admin access:", error);
      toast({
        title: "Error",
        description: "Failed to verify access permissions.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Activity className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading security monitoring...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Access Restricted
            </CardTitle>
            <CardDescription>
              Administrator privileges are required to access the security monitoring dashboard.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2 sm:gap-3">
            <Shield className="h-6 w-6 sm:h-8 sm:w-8 flex-shrink-0" />
            <span className="truncate">Security Monitoring Dashboard</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Real-time security insights and threat detection
          </p>
        </div>
      </div>

      <SecurityMetricsCards />

      <Tabs defaultValue="overview" className="space-y-4 sm:space-y-6">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex md:grid md:grid-cols-2 lg:grid-cols-5 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              <TabsTrigger value="overview" className="flex items-center gap-2 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                <Activity className="h-4 w-4 flex-shrink-0" />
                <span>Overview</span>
              </TabsTrigger>
              <TabsTrigger value="auth" className="flex items-center gap-2 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                <Lock className="h-4 w-4 flex-shrink-0" />
                <span className="hidden sm:inline">Auth & Lockouts</span>
                <span className="sm:hidden">Auth</span>
              </TabsTrigger>
              <TabsTrigger value="cors" className="flex items-center gap-2 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                <Shield className="h-4 w-4 flex-shrink-0" />
                <span className="hidden sm:inline">CORS Security</span>
                <span className="sm:hidden">CORS</span>
              </TabsTrigger>
              <TabsTrigger value="threats" className="flex items-center gap-2 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span className="hidden sm:inline">Threat Detection</span>
                <span className="sm:hidden">Threats</span>
              </TabsTrigger>
              <TabsTrigger value="lockouts" className="flex items-center gap-2 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                <Lock className="h-4 w-4 flex-shrink-0" />
                <span className="hidden sm:inline">Manage Lockouts</span>
                <span className="sm:hidden">Lockouts</span>
              </TabsTrigger>
            </TabsList>
          </div>
        </div>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Authentication Activity (24h)</CardTitle>
                <CardDescription>Failed login attempts and rate limit triggers</CardDescription>
              </CardHeader>
              <CardContent>
                <AuthRateLimitChart timeRange="24h" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>CORS Rejections (24h)</CardTitle>
                <CardDescription>Blocked cross-origin requests by origin</CardDescription>
              </CardHeader>
              <CardContent>
                <CorsRejectionsChart timeRange="24h" />
              </CardContent>
            </Card>
          </div>

          <RecentSecurityEvents limit={10} />
        </TabsContent>

        <TabsContent value="auth" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Authentication Rate Limiting & Lockouts</CardTitle>
              <CardDescription>
                Monitor failed login attempts, blocked IPs, rate limits, and account lockouts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuthRateLimitChart timeRange="7d" detailed />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Top Blocked IPs</CardTitle>
              <CardDescription>Most frequently rate-limited IP addresses</CardDescription>
            </CardHeader>
            <CardContent>
              <RecentSecurityEvents limit={20} filterType="rate_limit_exceeded" />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cors" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>CORS Security Analysis</CardTitle>
              <CardDescription>
                Track rejected cross-origin requests and suspicious origins
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CorsRejectionsChart timeRange="7d" detailed />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rejected Origins</CardTitle>
              <CardDescription>Recent CORS policy violations</CardDescription>
            </CardHeader>
            <CardContent>
              <RecentSecurityEvents limit={20} filterType="cors_rejected" />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="threats" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Suspicious Activity Timeline</CardTitle>
              <CardDescription>
                Chronological view of potential security threats and anomalies
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SuspiciousActivityTimeline />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Security Incidents</CardTitle>
              <CardDescription>High-severity security events requiring attention</CardDescription>
            </CardHeader>
            <CardContent>
              <RecentSecurityEvents limit={15} filterType="account_locked" />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lockouts" className="space-y-6">
          <AccountLockoutManagement />
        </TabsContent>
      </Tabs>
    </div>
  );
}
