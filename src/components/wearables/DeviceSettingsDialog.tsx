
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserMeasurementDevice, MeasurementDeviceSettings } from '@/types/wearables';
import { getDeviceById } from '@/data/wearablesData';

interface DeviceSettingsDialogProps {
  isOpen: boolean;
  device: UserMeasurementDevice;
  onClose: () => void;
  onSave: (deviceId: string, updates: Partial<UserMeasurementDevice>) => Promise<boolean>;
  isLoading: boolean;
}

const DeviceSettingsDialog: React.FC<DeviceSettingsDialogProps> = ({
  isOpen,
  device,
  onClose,
  onSave,
  isLoading
}) => {
  const deviceInfo = getDeviceById(device.device_type);
  const [deviceName, setDeviceName] = useState(device.device_name);
  const [settings, setSettings] = useState<MeasurementDeviceSettings>({
    defaultUnit: 'metric',
    autoConnect: true,
    notifications: true,
    customFields: {}
  });
  
  useEffect(() => {
    if (device) {
      setDeviceName(device.device_name);
      setSettings({
        defaultUnit: device.settings?.defaultUnit || 'metric',
        autoConnect: device.settings?.autoConnect ?? true,
        notifications: device.settings?.notifications ?? true,
        customFields: device.settings?.customFields || {}
      });
    }
  }, [device]);
  
  const handleSave = async () => {
    try {
      const success = await onSave(device.id, {
        device_name: deviceName,
        settings: settings
      });
      
      if (success) {
        onClose();
      }
    } catch (err) {
      console.error('Failed to save device settings', err);
    }
  };
  
  if (!deviceInfo) return null;
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{deviceName} Settings</DialogTitle>
          <DialogDescription>
            Configure your {deviceInfo.name} device settings.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="device-name">Device Name</Label>
            <Input
              id="device-name"
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              disabled={isLoading}
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="default-unit">Default Unit System</Label>
            <Select
              value={settings.defaultUnit}
              onValueChange={(value) => 
                setSettings(prev => ({ ...prev, defaultUnit: value }))
              }
              disabled={isLoading}
            >
              <SelectTrigger id="default-unit">
                <SelectValue placeholder="Select unit system" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="metric">Metric (cm, kg)</SelectItem>
                <SelectItem value="imperial">Imperial (in, lb)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center justify-between">
            <Label htmlFor="auto-connect">Auto Connect</Label>
            <Switch
              id="auto-connect"
              checked={settings.autoConnect}
              onCheckedChange={(checked) => 
                setSettings(prev => ({ ...prev, autoConnect: checked }))
              }
              disabled={isLoading}
            />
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
          
          {/* Device specific fields could be added here based on device type */}
          {device.device_type === 'omron' && (
            <div className="grid gap-2">
              <Label htmlFor="measurement-interval">Measurement Interval (minutes)</Label>
              <Input
                id="measurement-interval"
                type="number"
                value={settings.customFields.measurementInterval || 60}
                onChange={(e) => 
                  setSettings(prev => ({
                    ...prev,
                    customFields: {
                      ...prev.customFields,
                      measurementInterval: parseInt(e.target.value) || 60
                    }
                  }))
                }
                min="1"
                max="1440"
                disabled={isLoading}
              />
            </div>
          )}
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

export default DeviceSettingsDialog;
