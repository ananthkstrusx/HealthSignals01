import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { FileText, Shield, Check, X, AlertCircle, Clock, Search } from 'lucide-react';

interface AuditLogEntry {
  id: string;
  senior_id: string;
  caregiver_id: string;
  consent_status: string;
  access_level: string;
  data_categories: string[];
  created_at: string;
  approved_at?: string;
  revoked_at?: string;
  notes?: string;
  senior_profile?: {
    first_name?: string;
    last_name?: string;
  };
  caregiver_profile?: {
    first_name?: string;
    last_name?: string;
  };
}

export const ConsentAuditLog: React.FC = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAuditLogs();
  }, [user]);

  const fetchAuditLogs = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const { data: logsData, error: logsError } = await supabase
        .from('senior_consent_management')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (logsError) throw logsError;

      if (!logsData || logsData.length === 0) {
        setLogs([]);
        return;
      }

      // Get unique user IDs
      const userIds = new Set<string>();
      logsData.forEach(log => {
        userIds.add(log.senior_id);
        userIds.add(log.caregiver_id);
      });

      // Fetch profiles
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', Array.from(userIds));

      const formattedLogs = logsData.map((log: any) => ({
        ...log,
        senior_profile: profilesData?.find(p => p.id === log.senior_id) || null,
        caregiver_profile: profilesData?.find(p => p.id === log.caregiver_id) || null,
      }));

      setLogs(formattedLogs);
    } catch (error: any) {
      console.error('Error fetching audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActionIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <Check className="h-4 w-4 text-green-600 dark:text-green-400" />;
      case 'denied':
        return <X className="h-4 w-4 text-red-600 dark:text-red-400" />;
      case 'revoked':
        return <AlertCircle className="h-4 w-4 text-orange-600 dark:text-orange-400" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />;
      default:
        return <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      approved: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      denied: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      revoked: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    };

    return (
      <Badge className={variants[status] || 'bg-gray-100 text-gray-800'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const getActionDescription = (entry: AuditLogEntry) => {
    const seniorName = `${entry.senior_profile?.first_name} ${entry.senior_profile?.last_name}`;
    const caregiverName = `${entry.caregiver_profile?.first_name} ${entry.caregiver_profile?.last_name}`;

    switch (entry.consent_status) {
      case 'pending':
        return `${caregiverName} requested consent from ${seniorName}`;
      case 'approved':
        return `${seniorName} approved access for ${caregiverName}`;
      case 'denied':
        return `${seniorName} denied access for ${caregiverName}`;
      case 'revoked':
        return `${seniorName} revoked access for ${caregiverName}`;
      default:
        return 'Consent action recorded';
    }
  };

  const filteredLogs = logs.filter(log => {
    const searchLower = searchTerm.toLowerCase();
    return (
      log.senior_profile?.first_name?.toLowerCase().includes(searchLower) ||
      log.senior_profile?.last_name?.toLowerCase().includes(searchLower) ||
      log.caregiver_profile?.first_name?.toLowerCase().includes(searchLower) ||
      log.caregiver_profile?.last_name?.toLowerCase().includes(searchLower) ||
      log.consent_status.toLowerCase().includes(searchLower)
    );
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Consent Audit Log
        </CardTitle>
        <CardDescription>
          Immutable record of all consent actions for compliance and security
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or status..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Audit Log Entries */}
        <ScrollArea className="h-[500px] rounded-md border p-4">
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-8">Loading audit logs...</p>
          ) : filteredLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              {searchTerm ? 'No matching audit logs found' : 'No audit logs yet'}
            </p>
          ) : (
            <div className="space-y-3">
              {filteredLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1">
                      {getActionIcon(entry.consent_status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-sm">
                          {getActionDescription(entry)}
                        </p>
                        {getStatusBadge(entry.consent_status)}
                      </div>
                      
                      <div className="flex flex-wrap gap-1 mt-2">
                        {entry.data_categories?.map((category) => (
                          <Badge key={category} variant="outline" className="text-xs">
                            {category}
                          </Badge>
                        ))}
                      </div>

                      {entry.notes && (
                        <p className="text-xs text-muted-foreground italic mt-2">
                          Note: {entry.notes}
                        </p>
                      )}

                      <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                        <span>Created: {new Date(entry.created_at).toLocaleString()}</span>
                        {entry.approved_at && (
                          <span>Approved: {new Date(entry.approved_at).toLocaleString()}</span>
                        )}
                        {entry.revoked_at && (
                          <span>Revoked: {new Date(entry.revoked_at).toLocaleString()}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Stats */}
        {!loading && logs.length > 0 && (
          <div className="grid grid-cols-4 gap-4 pt-4 border-t">
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                {logs.filter(l => l.consent_status === 'pending').length}
              </p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {logs.filter(l => l.consent_status === 'approved').length}
              </p>
              <p className="text-xs text-muted-foreground">Approved</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {logs.filter(l => l.consent_status === 'denied').length}
              </p>
              <p className="text-xs text-muted-foreground">Denied</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                {logs.filter(l => l.consent_status === 'revoked').length}
              </p>
              <p className="text-xs text-muted-foreground">Revoked</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
