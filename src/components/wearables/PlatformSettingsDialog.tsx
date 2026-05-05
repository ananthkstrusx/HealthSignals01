
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { WearablePlatform, UserWearableConnection, WearablePlatformSettings } from '@/types/wearables';
import { WEARABLE_PLATFORMS, getPlatformById } from '@/data/wearablesData';

interface PlatformSettingsDialogProps {
  isOpen: boolean;
  platform: WearablePlatform;
  connection?: UserWearableConnection;
  onClose: () => void;
  onSave: (settings: Partial<WearablePlatformSettings>) => Promise<boolean>;
  isLoading: boolean;
}

const PlatformSettingsDialog: React.FC<PlatformSettingsDialogProps> = ({
  isOpen,
  platform,
  connection,
  onClose,
  onSave,
  isLoading
}) => {
  const platformInfo = getPlatformById(platform);
  const [settings, setSettings] = useState<WearablePlatformSettings>({
    autoSync: true,
    syncFrequency: 'daily',
    dataTypesToSync: platformInfo?.dataTypes.map(d => d.toLowerCase()) || [],
    notifications: true
  });
  
  useEffect(() => {
    if (connection && connection.settings) {
      setSettings({
        autoSync: connection.settings.autoSync ?? true,
        syncFrequency: connection.settings.syncFrequency || 'daily',
        dataTypesToSync: connection.settings.dataTypesToSync || 
          (platformInfo?.dataTypes.map(d => d.toLowerCase()) || []),
        notifications: connection.settings.notifications ?? true
      });
    }
  }, [connection, platformInfo]);
  
  const handleSave = async () => {
    try {
      const success = await onSave(settings);
      if (success) {
        onClose();
      }
    } catch (err) {
      console.error('Failed to save settings', err);
    }
  };
  
  const toggleDataType = (dataType: string) => {
    setSettings(prev => {
      const isCurrentlySelected = prev.dataTypesToSync.includes(dataType.toLowerCase());
      
      if (isCurrentlySelected) {
        return {
          ...prev,
          dataTypesToSync: prev.dataTypesToSync.filter(dt => dt !== dataType.toLowerCase())
        };
      } else {
        return {
          ...prev,
          dataTypesToSync: [...prev.dataTypesToSync, dataType.toLowerCase()]
        };
      }
    });
  };
  
  if (!platformInfo) return null;
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{platformInfo.name} Settings</DialogTitle>
          <DialogDescription>
            Configure your connection settings for {platformInfo.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="auto-sync">Auto Sync</Label>
            <Switch
              id="auto-sync"
              checked={settings.autoSync}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, autoSync: checked }))
              }
              disabled={isLoading}
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="sync-frequency">Sync Frequency</Label>
            <Select
              value={settings.syncFrequency}
              onValueChange={(value) => 
                setSettings(prev => ({ ...prev, syncFrequency: value as 'hourly' | 'daily' | 'weekly' }))
              }
              disabled={isLoading || !settings.autoSync}
            >
              <SelectTrigger id="sync-frequency">
                <SelectValue placeholder="Select frequency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hourly">Hourly</SelectItem>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="grid gap-2">
            <Label>Data to Sync</Label>
            <div className="grid grid-cols-2 gap-2">
              {platformInfo.dataTypes.map((dataType) => (
                <div key={dataType} className="flex items-center space-x-2">
                  <Checkbox 
                    id={`dt-${dataType}`}
                    checked={settings.dataTypesToSync.includes(dataType.toLowerCase())}
                    onCheckedChange={() => toggleDataType(dataType)}
                    disabled={isLoading}
                  />
                  <Label htmlFor={`dt-${dataType}`} className="text-sm">{dataType}</Label>
                </div>
              ))}
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <Label htmlFor="notifications">Notifications</Label>
            <Switch
              id="notifications"
              checked={settings.notifications}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, notifications: checked }))
              }
              disabled={isLoading}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            Save Settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PlatformSettingsDialog;
