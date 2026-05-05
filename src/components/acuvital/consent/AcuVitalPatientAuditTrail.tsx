/**
 * AcuVital Patient Audit Trail
 * 
 * Shows patients a complete history of who accessed their data,
 * when, and what was accessed.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Eye, 
  FileEdit, 
  Download, 
  XCircle, 
  AlertTriangle,
  Shield,
  Clock,
  Filter
} from 'lucide-react';
import { AcuVitalAuditLogger, AuditLogEntry } from '@/services/acuvital/auditLogger';
import { getRoleDisplayName } from '@/services/acuvital/rbacPermissions';
import { formatDistanceToNow, format } from 'date-fns';

interface AcuVitalPatientAuditTrailProps {
  patientId: string;
  limit?: number;
}

export function AcuVitalPatientAuditTrail({ 
  patientId, 
  limit = 50 
}: AcuVitalPatientAuditTrailProps) {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'denied' | 'emergency'>('all');

  useEffect(() => {
    fetchLogs();
  }, [patientId, filter]);

  const fetchLogs = async () => {
    setLoading(true);
    const data = await AcuVitalAuditLogger.getPatientAuditTrail(patientId, {
      limit,
      onlyDenied: filter === 'denied',
      onlyEmergency: filter === 'emergency',
    });
    setLogs(data);
    setLoading(false);
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'view_vitals': return <Eye className="h-4 w-4" />;
      case 'annotate': return <FileEdit className="h-4 w-4" />;
      case 'export': return <Download className="h-4 w-4" />;
      case 'denied': return <XCircle className="h-4 w-4" />;
      case 'emergency_access': return <AlertTriangle className="h-4 w-4" />;
      case 'consent_grant': return <Shield className="h-4 w-4 text-green-500" />;
      case 'consent_revoke': return <Shield className="h-4 w-4 text-red-500" />;
      default: return <Eye className="h-4 w-4" />;
    }
  };

  const getStatusBadge = (entry: AuditLogEntry) => {
    if (entry.is_emergency_access) {
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <AlertTriangle className="h-3 w-3" />
          Emergency
        </Badge>
      );
    }
    if (!entry.access_granted) {
      return (
        <Badge variant="secondary" className="bg-red-100 text-red-700">
          Denied
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
        Granted
      </Badge>
    );
  };

  const formatAction = (action: string): string => {
    const labels: Record<string, string> = {
      view_vitals: 'Viewed vitals',
      annotate: 'Added annotation',
      export: 'Exported data',
      denied: 'Access denied',
      emergency_access: 'Emergency access',
      consent_grant: 'Consent granted',
      consent_revoke: 'Consent revoked',
    };
    return labels[action] || action;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-muted-foreground" />
          <span className="font-medium">Access History</span>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Events</SelectItem>
              <SelectItem value="denied">Denied Only</SelectItem>
              <SelectItem value="emergency">Emergency Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <ScrollArea className="h-[400px]">
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">
            Loading audit trail...
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Shield className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No access events recorded</p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <div
                key={log.id}
                className={`p-3 rounded-lg border ${
                  log.is_emergency_access 
                    ? 'border-red-200 bg-red-50/50' 
                    : !log.access_granted 
                      ? 'border-amber-200 bg-amber-50/50'
                      : 'border-border bg-card'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-full ${
                      log.is_emergency_access 
                        ? 'bg-red-100 text-red-600'
                        : !log.access_granted
                          ? 'bg-amber-100 text-amber-600'
                          : 'bg-muted text-muted-foreground'
                    }`}>
                      {getActionIcon(log.action)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {formatAction(log.action)}
                        </span>
                        {getStatusBadge(log)}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        By {getRoleDisplayName(log.accessor_role as any)}
                        {log.vital_categories?.length > 0 && (
                          <span> · {log.vital_categories.join(', ')}</span>
                        )}
                      </p>
                      {log.denial_reason && (
                        <p className="text-sm text-amber-600">
                          Reason: {log.denial_reason}
                        </p>
                      )}
                      {log.emergency_justification && (
                        <p className="text-sm text-red-600">
                          Justification: {log.emergency_justification}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <div>{format(new Date(log.timestamp), 'MMM d, yyyy')}</div>
                    <div>{format(new Date(log.timestamp), 'h:mm a')}</div>
                    <div className="text-[10px]">
                      {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {logs.length >= limit && (
        <div className="text-center">
          <Button variant="outline" size="sm">
            Load More
          </Button>
        </div>
      )}
    </div>
  );
}

export default AcuVitalPatientAuditTrail;
