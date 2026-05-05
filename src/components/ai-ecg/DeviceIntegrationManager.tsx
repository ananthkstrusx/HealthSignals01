import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Activity, Wifi, WifiOff, Settings, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { 
  ECGDevice, 
  ECGManufacturer, 
  ECGDeviceIntegrationService,
  DEVICE_MODELS 
} from '@/services/ecgDeviceIntegrations';

export const DeviceIntegrationManager: React.FC = () => {
  const [devices, setDevices] = useState<ECGDevice[]>([]);
  const [showAddDevice, setShowAddDevice] = useState(false);
  const { toast } = useToast();

  const [newDevice, setNewDevice] = useState<Partial<ECGDevice>>({
    manufacturer: 'ge_healthcare',
    model: '',
    serialNumber: '',
    apiEndpoint: '',
    apiKey: ''
  });

  const handleAddDevice = async () => {
    try {
      const connectedDevice = await ECGDeviceIntegrationService.connectDevice(newDevice);
      setDevices([...devices, connectedDevice]);
      
      toast({
        title: "Device Connected",
        description: `${connectedDevice.manufacturer} ${connectedDevice.model} connected successfully`
      });
      
      setShowAddDevice(false);
      setNewDevice({
        manufacturer: 'ge_healthcare',
        model: '',
        serialNumber: '',
        apiEndpoint: '',
        apiKey: ''
      });
    } catch (error) {
      toast({
        title: "Connection Failed",
        description: "Failed to connect to ECG device",
        variant: "destructive"
      });
    }
  };

  const handleDisconnectDevice = async (deviceId: string) => {
    try {
      await ECGDeviceIntegrationService.disconnectDevice(deviceId);
      setDevices(devices.filter(d => d.id !== deviceId));
      
      toast({
        title: "Device Disconnected",
        description: "Device has been disconnected"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to disconnect device",
        variant: "destructive"
      });
    }
  };

  const getManufacturerLabel = (manufacturer: ECGManufacturer): string => {
    const labels: Record<ECGManufacturer, string> = {
      ge_healthcare: 'GE Healthcare',
      philips: 'Philips',
      welch_allyn: 'Welch Allyn',
      alivecor: 'AliveCor',
      biotelemetry: 'BioTelemetry',
      irhythm_zio: 'iRhythm Zio',
      schiller: 'Schiller',
      nihon_kohden: 'Nihon Kohden',
      fukuda_denshi: 'Fukuda Denshi',
      mortara: 'Mortara'
    };
    return labels[manufacturer];
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'bg-green-500';
      case 'disconnected': return 'bg-gray-400';
      case 'error': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            ECG Device Integrations
          </span>
          <Button onClick={() => setShowAddDevice(!showAddDevice)} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Device
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {showAddDevice && (
          <Card className="mb-6 bg-gray-50">
            <CardContent className="pt-6 space-y-4">
              <div>
                <Label>Manufacturer</Label>
                <Select
                  value={newDevice.manufacturer}
                  onValueChange={(value: ECGManufacturer) => 
                    setNewDevice({ ...newDevice, manufacturer: value, model: '' })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ge_healthcare">GE Healthcare</SelectItem>
                    <SelectItem value="philips">Philips</SelectItem>
                    <SelectItem value="welch_allyn">Welch Allyn</SelectItem>
                    <SelectItem value="alivecor">AliveCor</SelectItem>
                    <SelectItem value="biotelemetry">BioTelemetry</SelectItem>
                    <SelectItem value="irhythm_zio">iRhythm Zio</SelectItem>
                    <SelectItem value="schiller">Schiller</SelectItem>
                    <SelectItem value="nihon_kohden">Nihon Kohden</SelectItem>
                    <SelectItem value="fukuda_denshi">Fukuda Denshi</SelectItem>
                    <SelectItem value="mortara">Mortara</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {newDevice.manufacturer && (
                <div>
                  <Label>Model</Label>
                  <Select
                    value={newDevice.model}
                    onValueChange={(value) => setNewDevice({ ...newDevice, model: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select model" />
                    </SelectTrigger>
                    <SelectContent>
                      {DEVICE_MODELS[newDevice.manufacturer]?.map((model) => (
                        <SelectItem key={model.model} value={model.model}>
                          {model.model} - {model.description}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label>Serial Number</Label>
                <Input
                  value={newDevice.serialNumber}
                  onChange={(e) => setNewDevice({ ...newDevice, serialNumber: e.target.value })}
                  placeholder="Device serial number"
                />
              </div>

              <div>
                <Label>API Endpoint (Optional)</Label>
                <Input
                  value={newDevice.apiEndpoint}
                  onChange={(e) => setNewDevice({ ...newDevice, apiEndpoint: e.target.value })}
                  placeholder="https://api.device.com/ecg"
                />
              </div>

              <div>
                <Label>API Key (Optional)</Label>
                <Input
                  type="password"
                  value={newDevice.apiKey}
                  onChange={(e) => setNewDevice({ ...newDevice, apiKey: e.target.value })}
                  placeholder="API authentication key"
                />
              </div>

              <div className="flex gap-2">
                <Button onClick={handleAddDevice} disabled={!newDevice.model}>
                  Connect Device
                </Button>
                <Button variant="outline" onClick={() => setShowAddDevice(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="connected">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="connected">Connected Devices</TabsTrigger>
            <TabsTrigger value="info">Device Info</TabsTrigger>
          </TabsList>

          <TabsContent value="connected" className="space-y-3 mt-4">
            {devices.length === 0 && !showAddDevice && (
              <div className="text-center py-12 text-muted-foreground">
                <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No ECG devices connected</p>
                <p className="text-sm">Add a device to start streaming live ECG data</p>
              </div>
            )}

            {devices.map((device) => (
              <Card key={device.id} className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {device.connectionStatus === 'connected' ? (
                      <Wifi className="h-5 w-5 text-green-500" />
                    ) : (
                      <WifiOff className="h-5 w-5 text-gray-400" />
                    )}
                    <div>
                      <h4 className="font-medium">{getManufacturerLabel(device.manufacturer)}</h4>
                      <p className="text-sm text-muted-foreground">{device.model}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(device.connectionStatus)}>
                      {device.connectionStatus}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDisconnectDevice(device.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Serial:</span>
                    <span className="ml-2">{device.serialNumber}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Leads:</span>
                    <span className="ml-2">{device.capabilities.leadCount}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Sample Rate:</span>
                    <span className="ml-2">{device.capabilities.samplingRate} Hz</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Last Sync:</span>
                    <span className="ml-2">
                      {device.lastSync ? new Date(device.lastSync).toLocaleTimeString() : 'Never'}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex gap-2 text-xs">
                  {device.capabilities.realTimeStreaming && (
                    <Badge variant="outline">Real-time Streaming</Badge>
                  )}
                  {device.capabilities.storedDataAccess && (
                    <Badge variant="outline">Stored Data</Badge>
                  )}
                  {device.capabilities.annotations && (
                    <Badge variant="outline">AI Annotations</Badge>
                  )}
                </div>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="info" className="mt-4">
            <Card className="p-4">
              <h3 className="font-medium mb-4">Supported Manufacturers & Models</h3>
              <div className="space-y-4">
                {Object.entries(DEVICE_MODELS).map(([manufacturer, models]) => (
                  <div key={manufacturer}>
                    <h4 className="font-medium text-sm mb-2">
                      {getManufacturerLabel(manufacturer as ECGManufacturer)}
                    </h4>
                    <div className="space-y-1 ml-4">
                      {models.map((model) => (
                        <div key={model.model} className="text-sm text-muted-foreground">
                          • {model.model} ({model.leadCount}-lead, {model.samplingRate}Hz)
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
