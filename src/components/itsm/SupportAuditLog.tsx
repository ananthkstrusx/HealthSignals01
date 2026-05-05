import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Clock, User } from 'lucide-react';
import { useSupportAudit, AuditEntry } from '@/hooks/useSupportAudit';

const actionLabels: Record<string, string> = {
  ticket_created: 'Ticket Created',
  status_changed: 'Status Changed',
  escalated: 'Escalated',
  assigned: 'Assigned',
  comment_added: 'Comment Added',
  resolved: 'Resolved',
  reopened: 'Reopened',
};

const SupportAuditLog: React.FC = () => {
  const { entries, loading, fetchAuditLog } = useSupportAudit();

  useEffect(() => {
    fetchAuditLog();
  }, [fetchAuditLog]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Shield className="h-5 w-5 text-united-navy" />
          Audit Trail
        </h2>
        <p className="text-sm text-muted-foreground">Complete audit history of all support operations</p>
      </div>

      {loading ? (
        <p className="text-muted-foreground text-center py-8">Loading audit log...</p>
      ) : entries.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">No audit entries found.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {entries.map(entry => (
            <Card key={entry.id}>
              <CardContent className="p-3 flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs">{actionLabels[entry.action] || entry.action}</Badge>
                    {entry.field_changed && (
                      <span className="text-xs text-muted-foreground">
                        {entry.field_changed}: {entry.old_value || '—'} → {entry.new_value || '—'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(entry.created_at).toLocaleString()}</span>
                    {entry.ticket_id && <span className="truncate">Ticket: {entry.ticket_id.slice(0, 8)}...</span>}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default SupportAuditLog;
