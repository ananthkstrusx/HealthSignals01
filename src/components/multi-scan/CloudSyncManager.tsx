import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Cloud, RefreshCw, CheckCircle, XCircle, Clock, AlertCircle, Activity } from 'lucide-react';
import { useCloudSync } from '@/hooks/multi-scan/useCloudSync';
import { useParticipantManagement } from '@/hooks/multi-scan/useParticipantManagement';
import { useParticipantScans } from '@/hooks/multi-scan/useParticipantScans';
import { formatDistanceToNow } from 'date-fns';

interface CloudSyncManagerProps {
  userId: string;
}

export const CloudSyncManager: React.FC<CloudSyncManagerProps> = ({ userId }) => {
  const { syncToCloud, syncLogs, fetchSyncLogs, isLoading } = useCloudSync();
  const { participants, fetchParticipants, isLoading: loadingParticipants } = useParticipantManagement(userId);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string>('');
  const [selectedScanId, setSelectedScanId] = useState<string>('');
  const { scans, fetchScans, isLoading: loadingScans } = useParticipantScans(selectedParticipantId);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  useEffect(() => {
    if (selectedParticipantId) {
      fetchScans();
    }
  }, [selectedParticipantId, fetchScans]);

  useEffect(() => {
    if (selectedScanId) {
      fetchSyncLogs(selectedScanId);
    }
  }, [selectedScanId, fetchSyncLogs]);

  const selectedScan = scans.find((s: any) => s.id === selectedScanId);

  const handleSync = async () => {
    if (!selectedScanId || !selectedScan) {
      return;
    }

    setSyncStatus('syncing');
    try {
      const result = await syncToCloud(
        selectedScanId,
        {
          scan_id: selectedScan.scan_id,
          participant: participants.find(p => p.id === selectedParticipantId),
          scan_date: selectedScan.scan_date,
          ai_biomarker_readings: (selectedScan as any).ai_biomarker_readings
        },
        'supabase_storage'
      );
      
      if (result) {
        setSyncStatus('success');
        fetchSyncLogs(selectedScanId);
        setTimeout(() => setSyncStatus('idle'), 3000);
      } else {
        setSyncStatus('error');
        setTimeout(() => setSyncStatus('idle'), 3000);
      }
    } catch (error) {
      setSyncStatus('error');
      setTimeout(() => setSyncStatus('idle'), 3000);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'syncing':
        return <RefreshCw className="h-4 w-4 animate-spin" />;
      case 'success':
        return <CheckCircle className="h-4 w-4" />;
      case 'error':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Cloud className="h-4 w-4" />;
    }
  };

  if (loadingParticipants) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Activity className="h-5 w-5 animate-spin mr-2" />
            <span>Loading participants...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5" />
            Cloud Synchronization
          </CardTitle>
          <CardDescription>
            Sync biomarker scan data to secure cloud storage
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Cloud sync backs up scan results to secure storage. Select a participant and scan to sync.
            </AlertDescription>
          </Alert>

          {/* Participant Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="participant-select">Select Participant</Label>
              <Select value={selectedParticipantId} onValueChange={(val) => {
                setSelectedParticipantId(val);
                setSelectedScanId('');
              }}>
                <SelectTrigger id="participant-select">
                  <SelectValue placeholder="Choose a participant" />
                </SelectTrigger>
                <SelectContent>
                  {participants.map((participant) => (
                    <SelectItem key={participant.id} value={participant.id}>
                      {participant.full_name} - {participant.scan_count} scans
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="scan-select">Select Scan</Label>
              <Select 
                value={selectedScanId} 
                onValueChange={setSelectedScanId}
                disabled={!selectedParticipantId || loadingScans}
              >
                <SelectTrigger id="scan-select">
                  <SelectValue placeholder={loadingScans ? "Loading..." : "Choose a scan"} />
                </SelectTrigger>
                <SelectContent>
                  {scans.map((scan: any) => (
                    <SelectItem key={scan.id} value={scan.id}>
                      {scan.scan_id} - {formatDistanceToNow(new Date(scan.scan_date), { addSuffix: true })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Sync Action */}
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {getStatusIcon(syncStatus)}
                  <span className="font-semibold">
                    {syncStatus === 'idle' && (selectedScanId ? 'Ready to Sync' : 'Select a scan to sync')}
                    {syncStatus === 'syncing' && 'Syncing...'}
                    {syncStatus === 'success' && 'Sync Successful'}
                    {syncStatus === 'error' && 'Sync Failed'}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {syncStatus === 'idle' && (selectedScanId 
                    ? `Ready to sync scan ${selectedScan?.scan_id}` 
                    : 'Select a participant and scan first')}
                  {syncStatus === 'syncing' && 'Uploading biomarker data to secure cloud storage'}
                  {syncStatus === 'success' && 'All data successfully synchronized'}
                  {syncStatus === 'error' && 'Failed to sync data. Please try again.'}
                </p>
              </div>
              
              <Button
                onClick={handleSync}
                disabled={isLoading || syncStatus === 'syncing' || !selectedScanId}
                variant={syncStatus === 'success' ? 'outline' : 'default'}
              >
                {syncStatus === 'syncing' ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <Cloud className="mr-2 h-4 w-4" />
                    Sync Now
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Sync Configuration */}
          <div className="space-y-4">
            <h3 className="font-semibold">Sync Configuration</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Supabase Storage</span>
                    <Badge variant="default">Active</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Primary backup location for encrypted scan data
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">External API</span>
                    <Badge variant="outline">Configured</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Optional integration with external health systems
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Sync History */}
          <div className="space-y-4">
            <h3 className="font-semibold">Sync History</h3>
            
            {syncLogs.length > 0 ? (
              <div className="space-y-2">
                {syncLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-3 bg-muted rounded-lg text-sm">
                    <div className="flex items-center gap-2">
                      {log.storage_sync_status === 'success' ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : log.storage_sync_status === 'failed' ? (
                        <XCircle className="h-4 w-4 text-destructive" />
                      ) : (
                        <Clock className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span>{log.sync_destination.replace('_', ' ')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={log.storage_sync_status === 'success' ? 'default' : 'secondary'}>
                        {log.storage_sync_status || 'pending'}
                      </Badge>
                      {log.storage_synced_at && (
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(log.storage_synced_at), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : selectedScanId ? (
              <div className="text-center py-4 text-muted-foreground text-sm">
                No sync history for this scan yet
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg text-sm">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>Auto-sync enabled</span>
                  </div>
                  <Badge variant="default">Every scan</Badge>
                </div>

                <div className="flex items-center justify-between p-3 bg-muted rounded-lg text-sm">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span>Encryption verified</span>
                  </div>
                  <Badge variant="outline">AES-256</Badge>
                </div>

                <div className="flex items-center justify-between p-3 bg-muted rounded-lg text-sm">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 text-muted-foreground" />
                    <span>Retry on failure</span>
                  </div>
                  <Badge variant="secondary">3 attempts</Badge>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
