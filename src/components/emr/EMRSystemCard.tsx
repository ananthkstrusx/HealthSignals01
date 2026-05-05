
import React from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, Link, Settings, Unplug, RefreshCw, Trash2 } from 'lucide-react';
import { EMRIntegrationInfo, UserEMRIntegration } from '@/types/emr';
import { format } from 'date-fns';

interface EMRSystemCardProps {
  emrInfo: EMRIntegrationInfo;
  integration?: UserEMRIntegration;
  onConnect: () => void;
  onDisconnect: () => void;
  onDelete: () => void;
  onSync: () => void;
  onSettings: () => void;
  isLoading: boolean;
  isSyncing: boolean;
}

const EMRSystemCard: React.FC<EMRSystemCardProps> = ({
  emrInfo,
  integration,
  onConnect,
  onDisconnect,
  onDelete,
  onSync,
  onSettings,
  isLoading,
  isSyncing
}) => {
  const isConnected = integration?.is_connected;
  
  return (
    <Card className={`overflow-hidden ${isConnected ? 'border-primary/30' : ''}`}>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">{emrInfo.name}</CardTitle>
            <CardDescription className="mt-1">{emrInfo.description}</CardDescription>
          </div>
          {isConnected && (
            <Badge variant="outline" className="bg-primary/10 text-primary">
              Connected
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pb-2">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {emrInfo.capabilities.map((capability, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {capability}
              </Badge>
            ))}
          </div>
          
          {integration?.last_sync_at && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
              <Clock className="h-3 w-3" />
              <span>Last sync: {format(new Date(integration.last_sync_at), 'MMM d, yyyy HH:mm')}</span>
            </div>
          )}
          
          {emrInfo.apiDocUrl && (
            <div className="flex items-center gap-1 text-xs text-primary mt-1">
              <Link className="h-3 w-3" />
              <a 
                href={emrInfo.apiDocUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="hover:underline"
              >
                API Documentation
              </a>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2 pt-2">
        {!isConnected ? (
          <Button 
            onClick={onConnect} 
            disabled={isLoading}
            size="sm"
            className="w-full"
          >
            Connect
          </Button>
        ) : (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={onSync}
              disabled={isSyncing || isLoading}
              className="flex-1"
            >
              {isSyncing ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Sync Data
                </>
              )}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={onSettings}
              disabled={isLoading}
            >
              <Settings className="h-4 w-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={onDisconnect}
              disabled={isLoading}
            >
              <Unplug className="h-4 w-4" />
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={onDelete}
              disabled={isLoading}
              className="text-red-500 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
};

export default EMRSystemCard;
