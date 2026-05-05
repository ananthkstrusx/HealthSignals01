
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { 
  Wifi, 
  WifiOff, 
  Cloud, 
  HardDrive, 
  RefreshCw, 
  AlertTriangle,
  CheckCircle 
} from 'lucide-react';
import { useOfflineBiomarkers } from '@/hooks/useOfflineBiomarkers';

interface OfflineStatusIndicatorProps {
  className?: string;
  compact?: boolean;
}

export const OfflineStatusIndicator: React.FC<OfflineStatusIndicatorProps> = ({
  className = '',
  compact = false
}) => {
  const {
    isOnline,
    isOfflineEnabled,
    offlineStats,
    connectionStatus,
    handleSync,
    syncInProgress,
    lastSyncAttempt,
  } = useOfflineBiomarkers();

  if (compact) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        {isOnline ? (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <Wifi className="h-3 w-3 mr-1" />
            Online
          </Badge>
        ) : (
          <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
            <WifiOff className="h-3 w-3 mr-1" />
            Offline
          </Badge>
        )}
        
        {offlineStats.pendingScans > 0 && (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <HardDrive className="h-3 w-3 mr-1" />
            {offlineStats.pendingScans} pending
          </Badge>
        )}
        
        {syncInProgress && (
          <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
            <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
            Syncing
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          {isOnline ? (
            <>
              <Wifi className="h-4 w-4 text-green-600" />
              Connection Status
            </>
          ) : (
            <>
              <WifiOff className="h-4 w-4 text-orange-600" />
              Offline Mode
            </>
          )}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Connection Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Network</span>
          <div className="flex items-center gap-2">
            {isOnline ? (
              <Badge variant="outline" className="bg-green-50 text-green-700">
                <CheckCircle className="h-3 w-3 mr-1" />
                Connected
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-orange-50 text-orange-700">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Disconnected
              </Badge>
            )}
          </div>
        </div>

        {/* Connection Quality */}
        {isOnline && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Quality</span>
            <Badge 
              variant="outline" 
              className={
                connectionStatus.isSlowConnection 
                  ? "bg-yellow-50 text-yellow-700" 
                  : "bg-green-50 text-green-700"
              }
            >
              {connectionStatus.isSlowConnection ? 'Slow' : 'Good'}
            </Badge>
          </div>
        )}

        {/* Offline Storage */}
        {isOfflineEnabled && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Offline Scans</span>
              <span className="text-sm font-medium">
                {offlineStats.totalOfflineScans}
              </span>
            </div>

            {offlineStats.pendingScans > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Pending Sync</span>
                <Badge variant="outline" className="bg-blue-50 text-blue-700">
                  {offlineStats.pendingScans}
                </Badge>
              </div>
            )}

            {/* Storage Usage */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Storage</span>
                <span className="text-xs text-muted-foreground">
                  {Math.round(offlineStats.storageUsed / 1024)} KB used
                </span>
              </div>
              <Progress 
                value={(offlineStats.storageUsed / (offlineStats.storageUsed + offlineStats.storageAvailable)) * 100} 
                className="h-2"
              />
            </div>
          </>
        )}

        {/* Last Sync */}
        {lastSyncAttempt && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Last Sync</span>
            <span className="text-xs text-muted-foreground">
              {lastSyncAttempt.toLocaleTimeString()}
            </span>
          </div>
        )}

        {/* Sync Button */}
        {isOnline && offlineStats.pendingScans > 0 && (
          <Button
            onClick={handleSync}
            disabled={syncInProgress}
            size="sm"
            className="w-full"
          >
            {syncInProgress ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                <Cloud className="h-4 w-4 mr-2" />
                Sync {offlineStats.pendingScans} Scans
              </>
            )}
          </Button>
        )}

        {/* Offline Notice */}
        {!isOnline && isOfflineEnabled && (
          <div className="text-xs text-muted-foreground bg-blue-50 p-2 rounded">
            <HardDrive className="h-3 w-3 inline mr-1" />
            Scans are being saved locally and will sync when online
          </div>
        )}
      </CardContent>
    </Card>
  );
};
