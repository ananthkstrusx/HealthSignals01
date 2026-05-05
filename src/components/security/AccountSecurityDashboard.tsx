import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Shield, AlertTriangle, CheckCircle, XCircle, Monitor, MapPin, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

interface AuthAttempt {
  id: string;
  timestamp: number;
  event_message: string;
  level: string;
  msg: string;
  path: string | null;
  status: string | null;
  error: string | null;
}

interface ParsedAuthEvent {
  timestamp: Date;
  action: string;
  status: 'success' | 'failed';
  ipAddress: string;
  device: string;
  location: string;
  provider: string;
  error?: string;
}

const AccountSecurityDashboard: React.FC = () => {
  const { user } = useAuth();
  const [authAttempts, setAuthAttempts] = useState<ParsedAuthEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalLogins: 0,
    failedAttempts: 0,
    suspiciousActivity: 0,
    uniqueDevices: 0,
  });

  useEffect(() => {
    fetchAuthAttempts();
    const interval = setInterval(fetchAuthAttempts, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [user]);

  const fetchAuthAttempts = async () => {
    if (!user) return;

    try {
      // Fetch from security_audit_log table
      const { data: auditData, error: auditError } = await supabase
        .from('security_audit_log')
        .select('*')
        .eq('user_id', user.id)
        .in('action', ['login_success', 'login_failed', 'login_attempt', 'password_reset', 'token_refresh', 'auth_failed', 'session_created'])
        .order('created_at', { ascending: false })
        .limit(50);

      if (!auditError && auditData) {
        const parsed = parseAuditLogs(auditData);
        setAuthAttempts(parsed);
        calculateStats(parsed);
      }
    } catch (err) {
      console.error('Error fetching auth attempts:', err);
    } finally {
      setLoading(false);
    }
  };

  const parseAuditLogs = (logs: any[]): ParsedAuthEvent[] => {
    return logs.map(log => {
      const details = log.details || {};
      const isSuccess = log.action.includes('success') || log.action === 'login_attempt' && !log.action.includes('failed');
      const isFailed = log.action.includes('failed') || log.severity === 'high';

      return {
        timestamp: new Date(log.created_at),
        action: formatAction(log.action),
        status: isFailed ? 'failed' : 'success',
        ipAddress: log.ip_address || details.ip_address || 'Unknown',
        device: details.user_agent || details.device || extractDevice(details.referer || ''),
        location: details.location || 'Unknown',
        provider: details.provider || details.method || 'email',
        error: details.error || (isFailed ? log.action : undefined),
      };
    });
  };

  const formatAction = (action: string): string => {
    return action
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const extractDevice = (referer: string): string => {
    if (!referer) return 'Unknown';
    if (referer.includes('localhost')) return 'Development Browser';
    return 'Web Browser';
  };

  const calculateStats = (attempts: ParsedAuthEvent[]) => {
    const failed = attempts.filter(a => a.status === 'failed').length;
    const suspicious = attempts.filter(a => 
      a.status === 'failed' || a.error || a.action.toLowerCase().includes('suspicious')
    ).length;
    const devices = new Set(attempts.map(a => a.device)).size;

    setStats({
      totalLogins: attempts.filter(a => a.status === 'success').length,
      failedAttempts: failed,
      suspiciousActivity: suspicious,
      uniqueDevices: devices,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-1 sm:gap-2">
              <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-green-500 flex-shrink-0" />
              <span className="truncate">Successful Logins</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-xl sm:text-2xl font-bold">{stats.totalLogins}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">Last 50 attempts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-1 sm:gap-2">
              <XCircle className="h-3 w-3 sm:h-4 sm:w-4 text-red-500 flex-shrink-0" />
              <span className="truncate">Failed Attempts</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-xl sm:text-2xl font-bold">{stats.failedAttempts}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">Unsuccessful logins</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-1 sm:gap-2">
              <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-500 flex-shrink-0" />
              <span className="truncate">Suspicious</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-xl sm:text-2xl font-bold">{stats.suspiciousActivity}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">Security events</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-1 sm:gap-2">
              <Monitor className="h-3 w-3 sm:h-4 sm:w-4 text-blue-500 flex-shrink-0" />
              <span className="truncate">Unique Devices</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
            <div className="text-xl sm:text-2xl font-bold">{stats.uniqueDevices}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground">Devices used</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Login History */}
      <Card>
        <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Shield className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" />
            Recent Login History
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            View your recent authentication attempts
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6">
          {authAttempts.length === 0 ? (
            <div className="text-center py-6 sm:py-8 text-muted-foreground text-sm">
              No authentication history available
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="block sm:hidden space-y-3">
                {authAttempts.map((attempt, index) => (
                  <div 
                    key={index} 
                    className={`p-3 border rounded-lg space-y-2 ${attempt.status === 'failed' ? 'bg-destructive/5 border-destructive/20' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      {attempt.status === 'success' ? (
                        <Badge variant="outline" className="bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 text-[10px]">
                          <CheckCircle className="h-2.5 w-2.5 mr-1" />
                          Success
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20 text-[10px]">
                          <XCircle className="h-2.5 w-2.5 mr-1" />
                          Failed
                        </Badge>
                      )}
                      <Badge variant="secondary" className="text-[10px]">
                        {attempt.provider}
                      </Badge>
                    </div>
                    
                    <div className="text-xs font-medium">{attempt.action}</div>
                    {attempt.error && (
                      <p className="text-[10px] text-destructive">{attempt.error}</p>
                    )}
                    
                    <div className="flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        {format(attempt.timestamp, 'MMM dd, HH:mm')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Monitor className="h-2.5 w-2.5" />
                        {attempt.device}
                      </span>
                      <span className="flex items-center gap-1 font-mono">
                        <MapPin className="h-2.5 w-2.5" />
                        {attempt.ipAddress}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Desktop Table View */}
              <div className="hidden sm:block rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs">Timestamp</TableHead>
                      <TableHead className="text-xs">Action</TableHead>
                      <TableHead className="text-xs">IP Address</TableHead>
                      <TableHead className="text-xs">Device</TableHead>
                      <TableHead className="text-xs">Provider</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {authAttempts.map((attempt, index) => (
                      <TableRow key={index} className={attempt.status === 'failed' ? 'bg-destructive/5' : ''}>
                        <TableCell className="py-2">
                          {attempt.status === 'success' ? (
                            <Badge variant="outline" className="bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 text-[10px]">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Success
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20 text-[10px]">
                              <XCircle className="h-3 w-3 mr-1" />
                              Failed
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="py-2">
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs">
                              {format(attempt.timestamp, 'MMM dd, yyyy HH:mm:ss')}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-2">
                          <span className="text-xs font-medium">{attempt.action}</span>
                          {attempt.error && (
                            <p className="text-[10px] text-destructive mt-1">{attempt.error}</p>
                          )}
                        </TableCell>
                        <TableCell className="py-2">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs font-mono">{attempt.ipAddress}</span>
                          </div>
                        </TableCell>
                        <TableCell className="py-2">
                          <div className="flex items-center gap-2">
                            <Monitor className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs">{attempt.device}</span>
                          </div>
                        </TableCell>
                        <TableCell className="py-2">
                          <Badge variant="secondary" className="text-[10px]">
                            {attempt.provider}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AccountSecurityDashboard;
