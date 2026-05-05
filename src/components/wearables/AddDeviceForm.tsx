
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle } from 'lucide-react';
import { MeasurementDeviceInfo, MeasurementDevice } from '@/types/wearables';
import { MEASUREMENT_DEVICES } from '@/data/wearablesData';

interface AddDeviceFormProps {
  onAddDevice: (
    deviceType: MeasurementDevice, 
    deviceName: string, 
    deviceInfo: {
      device_id?: string;
      model?: string;
    }
  ) => Promise<boolean>;
  isLoading: boolean;
}

const AddDeviceForm: React.FC<AddDeviceFormProps> = ({ onAddDevice, isLoading }) => {
  const [open, setOpen] = useState(false);
  const [deviceType, setDeviceType] = useState<MeasurementDevice>('other');
  const [deviceName, setDeviceName] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [model, setModel] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const selectedDeviceInfo = MEASUREMENT_DEVICES.find(d => d.id === deviceType);
  
  const resetForm = () => {
    setDeviceType('other');
    setDeviceName('');
    setDeviceId('');
    setModel('');
    setError(null);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (!deviceName.trim()) {
      setError('Device name is required');
      return;
    }
    
    try {
      const success = await onAddDevice(deviceType, deviceName, {
        device_id: deviceId || undefined,
        model: model || undefined
      });
      
      if (success) {
        setOpen(false);
        resetForm();
      }
    } catch (err) {
      setError('An error occurred while adding the device');
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) resetForm();
    }}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <PlusCircle className="h-4 w-4 mr-2" />
          Add New Device
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add Measurement Device</DialogTitle>
            <DialogDescription>
              Add a new measurement device to your health profile.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="device-type">Device Type</Label>
              <Select
                value={deviceType}
                onValueChange={(value) => setDeviceType(value as MeasurementDevice)}
                disabled={isLoading}
              >
                <SelectTrigger id="device-type">
                  <SelectValue placeholder="Select device type" />
                </SelectTrigger>
                <SelectContent>
                  {MEASUREMENT_DEVICES.map((device) => (
                    <SelectItem key={device.id} value={device.id}>
                      {device.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="device-name">Device Name</Label>
              <Input
                id="device-name"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="My Blood Pressure Monitor"
                disabled={isLoading}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="device-model">Model (Optional)</Label>
              <Input
                id="device-model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={selectedDeviceInfo?.name ? `${selectedDeviceInfo.name} Model` : 'Device Model'}
                disabled={isLoading}
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="device-id">Device ID (Optional)</Label>
              <Input
                id="device-id"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                placeholder="Serial number or identifier"
                disabled={isLoading}
              />
            </div>
            
            {selectedDeviceInfo && (
              <div className="text-sm bg-muted p-2 rounded">
                <div className="font-medium mb-1">{selectedDeviceInfo.name} Connection:</div>
                <p className="text-muted-foreground text-xs">{selectedDeviceInfo.connectInstructions}</p>
              </div>
            )}
            
            {error && (
              <div className="text-sm text-destructive">
                {error}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Adding...' : 'Add Device'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddDeviceForm;
