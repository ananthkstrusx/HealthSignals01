import React, { useState, useEffect, useCallback } from 'react';
import { WifiOff, Wifi, RefreshCw, HardDrive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export function OfflineIndicator({ className }: { className?: string }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastOnlineAt, setLastOnlineAt] = useState<Date | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => {
      setIsOnline(false);
      setLastOnlineAt(new Date());
    };

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Check pending sync items periodically
  useEffect(() => {
    const checkPending = async () => {
      try {
        const keys = Object.keys(localStorage).filter(k => k.startsWith('offline_sync_queue_'));
        let count = 0;
        for (const key of keys) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const items = JSON.parse(raw);
            count += items.filter((i: any) => !i.synced).length;
          }
        }
        setPendingCount(count);
      } catch {
        setPendingCount(0);
      }
    };

    checkPending();
    const interval = setInterval(checkPending, 5000);
    return () => clearInterval(interval);
  }, []);

  // When online and no pending items, hide completely
  if (isOnline && pendingCount === 0) {
    return null;
  }

  return (
    <TooltipProvider>
      <Popover>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  'relative h-8 w-8 sm:h-9 sm:w-9',
                  !isOnline && 'text-orange-600 dark:text-orange-400',
                  className
                )}
              >
                {isOnline ? (
                  <Wifi className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <WifiOff className="h-4 w-4" />
                )}
                {/* Pulsing dot when offline or has pending */}
                {(!isOnline || pendingCount > 0) && (
                  <span className={cn(
                    'absolute top-1 right-1 h-2.5 w-2.5 rounded-full border-2 border-background',
                    !isOnline
                      ? 'bg-orange-500 animate-pulse'
                      : 'bg-blue-500'
                  )} />
                )}
              </Button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent>
            {isOnline
              ? `${pendingCount} items pending sync`
              : 'Offline — data will sync when reconnected'}
          </TooltipContent>
        </Tooltip>

        <PopoverContent className="w-64 p-3" align="end">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {isOnline ? (
                <Wifi className="h-4 w-4 text-green-600" />
              ) : (
                <WifiOff className="h-4 w-4 text-orange-600" />
              )}
              <span className="text-sm font-medium">
                {isOnline ? 'Connected' : 'Offline'}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  'ml-auto text-xs',
                  isOnline
                    ? 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300'
                    : 'bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300'
                )}
              >
                {isOnline ? 'Online' : 'Offline'}
              </Badge>
            </div>

            {pendingCount > 0 && (
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <HardDrive className="h-3.5 w-3.5" />
                  Pending sync
                </div>
                <Badge variant="secondary" className="text-xs">
                  {pendingCount}
                </Badge>
              </div>
            )}

            {lastOnlineAt && !isOnline && (
              <p className="text-xs text-muted-foreground">
                Last online: {lastOnlineAt.toLocaleTimeString()}
              </p>
            )}

            {!isOnline && (
              <p className="text-xs text-muted-foreground bg-muted p-2 rounded">
                Data is saved locally and will sync automatically when connectivity returns.
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  );
}
