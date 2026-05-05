import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Shield, Database, FileText, Download, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const DataLoggingNode: React.FC = () => {
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const loadAuditLogs = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('aibvm_audit_logs')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(50);

      if (error) throw error;
      setAuditLogs(data || []);
    } catch (error) {
      console.error('Error loading audit logs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const exportAuditLogs = () => {
    const csvContent = [
      'Timestamp,Study ID,Action Type,User ID,Details',
      ...auditLogs.map((log: any) => 
        `${log.timestamp},${log.study_id},${log.action_type},${log.user_id || 'System'},${JSON.stringify(log.action_details).replace(/,/g, ';')}`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aibvm_audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getActionTypeColor = (actionType: string) => {
    const colors: Record<string, string> = {
      'measurement_created': 'bg-blue-100 text-blue-800',
      'lab_data_linked': 'bg-green-100 text-green-800',
      'validation_calculated': 'bg-purple-100 text-purple-800',
      'sync_completed': 'bg-gray-100 text-gray-800',
      'error_logged': 'bg-red-100 text-red-800'
    };
    return colors[actionType] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      {/* Node Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Node 4: Data Logging & Audit Trail
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <strong>Inputs:</strong> Measurement Node + Lab Linkage Node Outputs
            </div>
            <div>
              <strong>Processing:</strong> Store readings, retries, error flags, timestamps, device metadata, AI model version
            </div>
            <div>
              <strong>Outputs:</strong> Immutable Audit Log (JSON), Complete traceability record
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Audit Logs List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Immutable Audit Logs
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadAuditLogs}
                  disabled={isLoading}
                >
                  Refresh
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={exportAuditLogs}
                  disabled={auditLogs.length === 0}
                >
                  <Download className="h-3 w-3 mr-1" />
                  Export
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {auditLogs.map((log: any) => (
                <div 
                  key={log.id} 
                  className="p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setSelectedLog(log)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Badge className={getActionTypeColor(log.action_type)}>
                      {log.action_type.replace('_', ' ').toUpperCase()}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-sm space-y-1">
                    <div><strong>Study:</strong> {log.study_id.split('-')[1]}</div>
                    {log.measurement_id && (
                      <div><strong>Measurement:</strong> {log.measurement_id.substr(0, 8)}...</div>
                    )}
                    {log.lab_data_id && (
                      <div><strong>Lab Data:</strong> {log.lab_data_id.substr(0, 8)}...</div>
                    )}
                    {log.user_id && (
                      <div><strong>User:</strong> {log.user_id.substr(0, 8)}...</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="text-xs text-muted-foreground">
                      Sync: {log.is_synced ? '✓' : '⏳'}
                    </div>
                    {log.app_version && (
                      <div className="text-xs text-muted-foreground">
                        v{log.app_version}
                      </div>
                    )}
                    <Eye className="h-3 w-3 text-muted-foreground ml-auto" />
                  </div>
                </div>
              ))}
              {auditLogs.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  {isLoading ? 'Loading audit logs...' : 'No audit logs available'}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Log Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              Log Details & Metadata
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedLog ? (
              <div className="space-y-4">
                <div className="p-3 border rounded-lg">
                  <div className="text-sm font-medium mb-2">Basic Information</div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><strong>Log ID:</strong></div>
                    <div className="font-mono text-xs">{selectedLog.id}</div>
                    <div><strong>Study ID:</strong></div>
                    <div>{selectedLog.study_id}</div>
                    <div><strong>Action:</strong></div>
                    <div>{selectedLog.action_type}</div>
                    <div><strong>Timestamp:</strong></div>
                    <div>{new Date(selectedLog.timestamp).toLocaleString()}</div>
                    <div><strong>Synced:</strong></div>
                    <div>{selectedLog.is_synced ? 'Yes' : 'No'}</div>
                  </div>
                </div>

                <div className="p-3 border rounded-lg">
                  <div className="text-sm font-medium mb-2">Action Details</div>
                  <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
                    {JSON.stringify(selectedLog.action_details, null, 2)}
                  </pre>
                </div>

                {selectedLog.device_metadata && Object.keys(selectedLog.device_metadata).length > 0 && (
                  <div className="p-3 border rounded-lg">
                    <div className="text-sm font-medium mb-2">Device Metadata</div>
                    <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
                      {JSON.stringify(selectedLog.device_metadata, null, 2)}
                    </pre>
                  </div>
                )}

                <div className="p-3 border rounded-lg">
                  <div className="text-sm font-medium mb-2">System Information</div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {selectedLog.app_version && (
                      <>
                        <div><strong>App Version:</strong></div>
                        <div>{selectedLog.app_version}</div>
                      </>
                    )}
                    {selectedLog.ai_model_version && (
                      <>
                        <div><strong>AI Model:</strong></div>
                        <div>{selectedLog.ai_model_version}</div>
                      </>
                    )}
                    <div><strong>Created:</strong></div>
                    <div>{new Date(selectedLog.created_at).toLocaleString()}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 p-3 border rounded-lg">
                  <Shield className="h-4 w-4 text-green-500" />
                  <div className="text-sm">
                    <strong>Compliance Status:</strong> Immutable record with full audit trail
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                Select a log entry to view details
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Audit Trail Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {auditLogs.length}
              </div>
              <div className="text-sm text-muted-foreground">Total Logs</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {auditLogs.filter((log: any) => log.is_synced).length}
              </div>
              <div className="text-sm text-muted-foreground">Synced</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {auditLogs.filter((log: any) => log.action_type === 'measurement_created').length}
              </div>
              <div className="text-sm text-muted-foreground">Measurements</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {auditLogs.filter((log: any) => log.action_type === 'lab_data_linked').length}
              </div>
              <div className="text-sm text-muted-foreground">Lab Links</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};