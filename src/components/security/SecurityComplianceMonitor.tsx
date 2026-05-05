import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, AlertTriangle, CheckCircle, Clock, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/auth/AuthProvider";
import { toast } from "sonner";

interface ComplianceIssue {
  id: string;
  type: 'security' | 'privacy' | 'audit' | 'configuration';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  recommendation: string;
  detected_at: string;
  resolved: boolean;
}

interface ComplianceMetrics {
  total_checks: number;
  passed_checks: number;
  failed_checks: number;
  compliance_score: number;
  last_scan: string;
  issues: ComplianceIssue[];
}

export function SecurityComplianceMonitor() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<ComplianceMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);

  const fetchComplianceData = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('security-compliance-scan', {
        body: { user_id: user?.id }
      });

      if (error) throw error;
      setMetrics(data);
    } catch (error) {
      console.error('Error fetching compliance data:', error);
      toast.error('Failed to load compliance data');
    } finally {
      setLoading(false);
    }
  };

  const runComplianceScan = async () => {
    setScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('security-compliance-scan', {
        body: { 
          user_id: user?.id,
          force_scan: true
        }
      });

      if (error) throw error;
      setMetrics(data);
      toast.success('Security compliance scan completed');
    } catch (error) {
      console.error('Error running compliance scan:', error);
      toast.error('Failed to run compliance scan');
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchComplianceData();
    }
  }, [user?.id]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
      case 'high':
        return <AlertTriangle className="h-4 w-4" />;
      case 'medium':
        return <Clock className="h-4 w-4" />;
      case 'low':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Shield className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Security Compliance Monitor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-8">
            <RefreshCw className="h-6 w-6 animate-spin" />
            <span className="ml-2">Loading compliance data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Security Compliance Dashboard
          </CardTitle>
          <Button 
            onClick={runComplianceScan}
            disabled={scanning}
            variant="outline"
          >
            {scanning ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                Scanning...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Run Scan
              </>
            )}
          </Button>
        </CardHeader>
        <CardContent>
          {metrics && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {Math.round(metrics.compliance_score)}%
                </div>
                <div className="text-sm text-muted-foreground">
                  Compliance Score
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {metrics.passed_checks}
                </div>
                <div className="text-sm text-muted-foreground">
                  Checks Passed
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {metrics.failed_checks}
                </div>
                <div className="text-sm text-muted-foreground">
                  Issues Found
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {metrics.total_checks}
                </div>
                <div className="text-sm text-muted-foreground">
                  Total Checks
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {metrics?.issues && metrics.issues.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Security Issues</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {metrics.issues.map((issue) => (
                <Alert key={issue.id}>
                  <div className="flex items-start gap-3">
                    {getSeverityIcon(issue.severity)}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-semibold">{issue.title}</h4>
                        <Badge variant={getSeverityColor(issue.severity)}>
                          {issue.severity.toUpperCase()}
                        </Badge>
                        <Badge variant="outline">
                          {issue.type.toUpperCase()}
                        </Badge>
                      </div>
                      <AlertDescription className="mb-2">
                        {issue.description}
                      </AlertDescription>
                      <div className="text-sm text-muted-foreground">
                        <strong>Recommendation:</strong> {issue.recommendation}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Detected: {new Date(issue.detected_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {metrics?.issues && metrics.issues.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-green-600 mb-2">
                All Security Checks Passed
              </h3>
              <p className="text-muted-foreground">
                No security compliance issues detected.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}