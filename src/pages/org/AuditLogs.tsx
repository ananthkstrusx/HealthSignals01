
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { Search, ClipboardList, Eye, Clock } from 'lucide-react';
import { OrganizationMobileLayout } from '@/components/organization/OrganizationMobileLayout';

interface AuditLog {
  id: string;
  patient_id: string;
  accessed_by: string;
  consent_id: string | null;
  scope: string;
  data_type: string;
  details: any;
  accessed_at: string;
  accessor_name?: string;
}

const AuditLogs: React.FC = () => {
  const { hasPermission, user } = useAuth();
  const { toast } = useToast();
  
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Check if user has admin permissions
  const isAdmin = hasPermission(['super_user', 'org_admin']);

  // If user is not an admin, redirect to unauthorized page
  if (!isAdmin) {
    return <Navigate to="/unauthorized" replace />;
  }

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      
      // First get the audit logs
      const { data: logsData, error: logsError } = await supabase
        .from('data_access_logs')
        .select('*')
        .order('accessed_at', { ascending: false })
        .limit(100);

      if (logsError) throw logsError;

      // Then get profile information for each accessed_by user
      const logsWithNames = await Promise.all(
        (logsData || []).map(async (log) => {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('first_name, last_name')
            .eq('id', log.accessed_by)
            .single();

          return {
            ...log,
            accessor_name: profileData ? 
              `${profileData.first_name || ''} ${profileData.last_name || ''}`.trim() || 'Unknown' : 
              'Unknown'
          };
        })
      );

      setLogs(logsWithNames);
    } catch (error: any) {
      console.error('Error fetching audit logs:', error);
      toast({
        title: 'Error',
        description: 'Failed to load audit logs',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    const searchLower = searchTerm.toLowerCase();
    return (
      log.data_type.toLowerCase().includes(searchLower) ||
      log.scope.toLowerCase().includes(searchLower) ||
      log.accessor_name?.toLowerCase().includes(searchLower)
    );
  });

  const getScopeBadgeVariant = (scope: string): "default" | "destructive" | "outline" | "secondary" => {
    switch (scope) {
      case 'full': return 'default';
      case 'vitals_only': return 'secondary';
      case 'notes_only': return 'outline';
      case 'limited_time': return 'destructive';
      default: return 'outline';
    }
  };

  return (
    <OrganizationMobileLayout
      title="Audit Logs"
      description="Track all data access activities within your organization for compliance and security monitoring"
      icon={ClipboardList}
      badges={[
        { label: "Security Monitoring", variant: 'default', icon: Eye },
        { label: "Compliance Tracking", variant: 'secondary', icon: ClipboardList },
        { label: "Real-time Logs", variant: 'outline', icon: Clock }
      ]}
    >
      <Card>
        <CardHeader>
          <CardTitle>Data Access Logs</CardTitle>
          <CardDescription>
            Monitor and audit all data access activities for security compliance
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex items-center justify-between">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Mobile-optimized table */}
          <div className="rounded-md border overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[120px]">Accessed By</TableHead>
                    <TableHead className="min-w-[100px]">Data Type</TableHead>
                    <TableHead className="min-w-[80px]">Scope</TableHead>
                    <TableHead className="min-w-[100px] hidden sm:table-cell">Patient ID</TableHead>
                    <TableHead className="min-w-[140px]">Accessed At</TableHead>
                    <TableHead className="min-w-[100px] hidden lg:table-cell">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <div className="flex items-center justify-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                          <span>Loading...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        <div className="text-muted-foreground">
                          <ClipboardList className="h-8 w-8 mx-auto mb-2 opacity-50" />
                          <p>No audit logs found</p>
                          <p className="text-sm">Data access activities will appear here</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLogs.map(log => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium text-sm">
                          {log.accessor_name}
                        </TableCell>
                        <TableCell className="capitalize text-sm">
                          {log.data_type}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getScopeBadgeVariant(log.scope)} className="text-xs">
                            {log.scope.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs hidden sm:table-cell">
                          {log.patient_id.slice(0, 8)}...
                        </TableCell>
                        <TableCell className="text-sm">
                          <div className="flex flex-col">
                            <span>{new Date(log.accessed_at).toLocaleDateString()}</span>
                            <span className="text-xs text-muted-foreground">
                              {new Date(log.accessed_at).toLocaleTimeString()}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {log.details && Object.keys(log.details).length > 0 ? (
                            <span className="text-xs text-muted-foreground">
                              {JSON.stringify(log.details).slice(0, 30)}...
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </OrganizationMobileLayout>
  );
};

export default AuditLogs;
