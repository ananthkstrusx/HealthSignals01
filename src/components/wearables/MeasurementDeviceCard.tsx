
import React from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { UserMeasurementDevice, MeasurementDeviceInfo } from '@/types/wearables';
import { MoreHorizontal, Settings, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';

interface MeasurementDeviceCardProps {
  device: UserMeasurementDevice;
  deviceInfo: MeasurementDeviceInfo;
  onSettings: () => void;
  onDelete: () => void;
  onToggleActive: (isActive: boolean) => void;
  isLoading: boolean;
}

const MeasurementDeviceCard: React.FC<MeasurementDeviceCardProps> = ({
  device,
  deviceInfo,
  onSettings,
  onDelete,
  onToggleActive,
  isLoading
}) => {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
              <img 
                src={deviceInfo.icon} 
                alt={deviceInfo.name} 
                className="h-8 w-8 object-contain"
              />
            </div>
            <div>
              <CardTitle>{device.device_name}</CardTitle>
              <CardDescription>{deviceInfo.name} {device.model || ''}</CardDescription>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Open menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onSettings}>
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="text-destructive focus:text-destructive" 
                onClick={onDelete}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Remove Device
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      
      <CardContent className="pb-2">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Active:</span>
            <Switch 
              checked={device.is_active} 
              onCheckedChange={onToggleActive}
              disabled={isLoading}
            />
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Last connected:</span>
            <span>
              {device.last_connected_at 
                ? formatDistanceToNow(new Date(device.last_connected_at), { addSuffix: true }) 
                : 'Never'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Parameters:</span>
            <span>{deviceInfo.measuredParameters.slice(0, 2).join(', ')}{deviceInfo.measuredParameters.length > 2 ? '...' : ''}</span>
          </div>
          {device.device_id && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Device ID:</span>
              <span className="text-xs font-mono">{device.device_id.substring(0, 10)}{device.device_id.length > 10 ? '...' : ''}</span>
            </div>
          )}
        </div>
      </CardContent>
      
      <CardFooter className="flex justify-between pt-2">
        <div>
          {device.is_active ? (
            <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
              Active
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-muted text-muted-foreground">
              Inactive
            </Badge>
          )}
        </div>
        
        <Button 
          variant="outline" 
          size="sm"
          onClick={onSettings}
          disabled={isLoading}
        >
          <Settings className="h-4 w-4 mr-2" />
          Configure
        </Button>
      </CardFooter>
    </Card>
  );
};

export default MeasurementDeviceCard;
