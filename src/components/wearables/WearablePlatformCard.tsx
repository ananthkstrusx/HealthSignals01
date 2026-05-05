
import React from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { WearablePlatformInfo, UserWearableConnection } from '@/types/wearables';
import { Link, ExternalLink, RefreshCw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { BrandLogo } from '@/components/layout/BrandLogo';

interface WearablePlatformCardProps {
  platform: WearablePlatformInfo;
  connection?: UserWearableConnection;
  onConnect: () => void;
  onDisconnect: () => void;
  onSync: () => void;
  onSettings: () => void;
  isLoading: boolean;
  isSyncing: boolean;
}

const WearablePlatformCard: React.FC<WearablePlatformCardProps> = ({
  platform,
  connection,
  onConnect,
  onDisconnect,
  onSync,
  onSettings,
  isLoading,
  isSyncing
}) => {
  const isConnected = connection?.is_connected || false;
  
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
              <BrandLogo className="h-8 w-8" alt="Forecura Logo" />
            </div>
            <CardTitle>{platform.name}</CardTitle>
          </div>
          {isConnected ? (
            <Badge variant="outline" className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20">
              Connected
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-muted text-muted-foreground">
              Not Connected
            </Badge>
          )}
        </div>
        <CardDescription className="mt-2">{platform.description}</CardDescription>
      </CardHeader>
      
      <CardContent className="pb-2">
        {isConnected && (
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Last synced:</span>
              <span>
                {connection?.last_sync_at 
                  ? formatDistanceToNow(new Date(connection.last_sync_at), { addSuffix: true }) 
                  : 'Never'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Data types:</span>
              <span>{platform.dataTypes.slice(0, 3).join(', ')}{platform.dataTypes.length > 3 ? '...' : ''}</span>
            </div>
          </div>
        )}
      </CardContent>
      
      <CardFooter className="flex flex-col sm:flex-row gap-2 pt-2">
        {isConnected ? (
          <>
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full sm:w-auto"
              onClick={onSync}
              disabled={isSyncing || isLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
              Sync Now
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full sm:w-auto"
              onClick={onSettings}
              disabled={isLoading}
            >
              Settings
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-full sm:w-auto text-destructive hover:text-destructive"
              onClick={onDisconnect}
              disabled={isLoading}
            >
              Disconnect
            </Button>
          </>
        ) : (
          <>
            <Button 
              className="w-full sm:w-auto"
              onClick={onConnect}
              disabled={isLoading}
            >
              <Link className="h-4 w-4 mr-2" />
              Connect
            </Button>
            {platform.learnMoreUrl && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="w-full sm:w-auto"
                onClick={() => window.open(platform.learnMoreUrl, '_blank')}
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Learn More
              </Button>
            )}
          </>
        )}
      </CardFooter>
    </Card>
  );
};

export default WearablePlatformCard;
