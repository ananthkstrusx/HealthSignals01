import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, AlertTriangle, CheckCircle, TrendingUp, Users, Activity } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { AuditLogger } from '@/utils/auditLogger';

interface SecurityStatus {
  security_checks: Array<{
    security_check: string;
    status: string;
    details: any;
  }>;
  audit_events_24h: number;
  status_time: string;
  system_health: string;
}

interface SecurityReport {
  report: Array<{
    report_section: string;
    summary: any;
  }>;
  period: {
    start: string;
    end: string;
  };
  generated_at: string;
}

export const SecurityDashboard: React.FC = () => {
  const { user } = useAuth();
  const { isAdmin, loading: permissionsLoading } = useSecurePermissions(user?.id);
  const [securityStatus, setSecurityStatus] = useState<SecurityStatus | null>(null);
  const [securityReport, setSecurityReport] = useState<SecurityReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if user has admin access
  if (permissionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin()) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center space-y-4">
            <Shield className="h-12 w-12 text-destructive mx-auto" />
            <h3 className="text-lg font-semibold">Access Denied</h3>
            <p className="text-muted-foreground">
              Administrative privileges required to access security dashboard.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const fetchSecurityStatus = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: functionError } = await supabase.functions.invoke('security-monitor', {
        body: { action: 'get_status' }
      });

      if (functionError) throw functionError;

      if (data.success) {
        setSecurityStatus(data.data);
        // Log security dashboard access
        AuditLogger.logDataAccess({
          patient_id: 'security_dashboard',
          data_type: 'security_status',
          operation: 'read',
          details: { dashboard_access: true }
        });
      } else {
        throw new Error(data.error || 'Failed to fetch security status');
      }
    } catch (err) {
      console.error('Error fetching security status:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch security status');
    } finally {
      setLoading(false);
    }
  };

  const generateSecurityReport = async () => {
    try {
      setLoading(true);
      setError(null);

      const endDate = new Date().toISOString();
      const startDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const { data, error: functionError } = await supabase.functions.invoke('security-monitor', {
        body: { 
          action: 'generate_report',
          startDate,
          endDate
        }
      });

      if (functionError) throw functionError;

      if (data.success) {
        setSecurityReport(data.data);
        // Log security report generation
        AuditLogger.logDataAccess({
          patient_id: 'security_report',
          data_type: 'security_analytics',
          operation: 'read',
          details: { report_generated: true, period: { start: startDate, end: endDate } }
        });
      } else {
        throw new Error(data.error || 'Failed to generate security report');
      }
    } catch (err) {
      console.error('Error generating security report:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate security report');
    } finally {
      setLoading(false);
    }
  };

  const runSecurityCheck = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: functionError } = await supabase.functions.invoke('security-monitor', {
        body: { action: 'check_violations' }
      });

      if (functionError) throw functionError;

      if (data.success) {
        // Refresh status after check
        await fetchSecurityStatus();
        // Log security check
        AuditLogger.logSecurityViolation({
          violation_type: 'manual_security_check',
          severity: 'low',
          description: 'Manual security violation check initiated',
          details: { check_time: new Date().toISOString() }
        });
      } else {
        throw new Error(data.error || 'Failed to run security check');
      }
    } catch (err) {
      console.error('Error running security check:', err);
      setError(err instanceof Error ? err.message : 'Failed to run security check');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSecurityStatus();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'ok': return 'success';
      case 'warning': return 'warning';
      case 'critical': return 'destructive';
      default: return 'secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'ok': return CheckCircle;
      case 'warning': return AlertTriangle;
      case 'critical': return AlertTriangle;
      default: return Shield;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Security Dashboard</h1>
            <p className="text-muted-foreground">Monitor database security and compliance</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={runSecurityCheck} disabled={loading} variant="outline">
            <AlertTriangle className="h-4 w-4 mr-2" />
            Run Security Check
          </Button>
          <Button onClick={generateSecurityReport} disabled={loading}>
            <TrendingUp className="h-4 w-4 mr-2" />
            Generate Report
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Security Status Overview */}
      {securityStatus && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">System Health</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="font-semibold">{securityStatus.system_health}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Audit Events (24h)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-600" />
                <span className="font-semibold">{securityStatus.audit_events_24h}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Last Updated</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground">
                {new Date(securityStatus.status_time).toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Security Checks */}
      {securityStatus?.security_checks && (
        <Card>
          <CardHeader>
            <CardTitle>Security Checks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {securityStatus.security_checks.map((check, index) => {
                const StatusIcon = getStatusIcon(check.status);
                return (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <StatusIcon className="h-5 w-5" />
                      <span className="font-medium">{check.security_check.replace(/_/g, ' ')}</span>
                    </div>
                    <Badge variant={getStatusColor(check.status) as any}>
                      {check.status}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Security Report */}
      {securityReport && (
        <Card>
          <CardHeader>
            <CardTitle>Security Report - Last 24 Hours</CardTitle>
            <p className="text-sm text-muted-foreground">
              Generated: {new Date(securityReport.generated_at).toLocaleString()}
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {securityReport.report.map((section, index) => (
                <Card key={index}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">
                      {section.report_section.replace(/_/g, ' ')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-xs bg-muted p-2 rounded overflow-auto">
                      {JSON.stringify(section.summary, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      )}
    </div>
  );
};