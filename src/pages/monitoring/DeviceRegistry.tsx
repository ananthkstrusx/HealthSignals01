import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Server, Plus, Wifi, WifiOff, AlertTriangle, Settings, Calendar } from "lucide-react";
import { toast } from "sonner";
import { fetchDevices, registerDevice, updateDevice, type MonitoringDevice } from "@/services/monitoringService";

const DEVICE_TYPES = [
  { value: 'multi-parameter-monitor', label: 'Multi-Parameter Monitor' },
  { value: 'pulse-oximeter', label: 'Pulse Oximeter' },
  { value: 'glucose-meter', label: 'Glucose Meter' },
  { value: 'blood-pressure-monitor', label: 'Blood Pressure Monitor' },
  { value: 'ecg-monitor', label: 'ECG Monitor' },
  { value: 'thermometer', label: 'Thermometer' },
  { value: 'weight-scale', label: 'Weight Scale' },
  { value: 'spirometer', label: 'Spirometer' },
];

const DeviceRegistry = () => {
  const [devices, setDevices] = useState<MonitoringDevice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newDevice, setNewDevice] = useState({
    manufacturer: '',
    model: '',
    serial_number: '',
    firmware_version: '',
    device_type: '',
    udi: '',
    calibration_date: '',
    certificate_expiry: '',
  });

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    setIsLoading(true);
    try {
      const data = await fetchDevices();
      setDevices(data);
    } catch (error) {
      console.error("Error loading devices:", error);
      toast.error("Failed to load devices");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterDevice = async () => {
    if (!newDevice.manufacturer || !newDevice.model || !newDevice.device_type) {
      toast.error("Please fill in required fields");
      return;
    }

    try {
      await registerDevice({
        ...newDevice,
        calibration_date: newDevice.calibration_date || undefined,
        certificate_expiry: newDevice.certificate_expiry || undefined,
      });
      toast.success("Device registered successfully");
      setDialogOpen(false);
      setNewDevice({
        manufacturer: '',
        model: '',
        serial_number: '',
        firmware_version: '',
        device_type: '',
        udi: '',
        calibration_date: '',
        certificate_expiry: '',
      });
      loadDevices();
    } catch (error) {
      console.error("Error registering device:", error);
      toast.error("Failed to register device");
    }
  };

  const handleStatusChange = async (deviceId: string, status: 'online' | 'offline' | 'maintenance') => {
    try {
      await updateDevice(deviceId, { status });
      toast.success(`Device status updated to ${status}`);
      loadDevices();
    } catch (error) {
      console.error("Error updating device:", error);
      toast.error("Failed to update device status");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'online':
        return <Badge className="bg-green-500"><Wifi className="h-3 w-3 mr-1" /> Online</Badge>;
      case 'offline':
        return <Badge variant="destructive"><WifiOff className="h-3 w-3 mr-1" /> Offline</Badge>;
      case 'maintenance':
        return <Badge variant="secondary"><Settings className="h-3 w-3 mr-1" /> Maintenance</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const isCalibrationOverdue = (date?: string) => {
    if (!date) return false;
    const calibDate = new Date(date);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    return calibDate < sixMonthsAgo;
  };

  const isCertificateExpiring = (date?: string) => {
    if (!date) return false;
    const expiry = new Date(date);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    return expiry < thirtyDaysFromNow;
  };

  const stats = {
    total: devices.length,
    online: devices.filter(d => d.status === 'online').length,
    offline: devices.filter(d => d.status === 'offline').length,
    maintenance: devices.filter(d => d.status === 'maintenance').length,
    calibrationOverdue: devices.filter(d => isCalibrationOverdue(d.calibration_date)).length,
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Devices</p>
            <p className="text-2xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Online</p>
            <p className="text-2xl font-bold text-green-600">{stats.online}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Offline</p>
            <p className="text-2xl font-bold text-red-600">{stats.offline}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Maintenance</p>
            <p className="text-2xl font-bold text-yellow-600">{stats.maintenance}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Calibration Due</p>
            <p className="text-2xl font-bold text-orange-600">{stats.calibrationOverdue}</p>
          </CardContent>
        </Card>
      </div>

      {/* Device Registry */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Server className="h-6 w-6 text-primary" />
              <div>
                <CardTitle>Device Registry</CardTitle>
                <CardDescription>Manage bedside devices and medical equipment</CardDescription>
              </div>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Register Device
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
                <DialogHeader className="flex-shrink-0">
                  <DialogTitle>Register New Device</DialogTitle>
                  <DialogDescription>Add a new medical device to the registry</DialogDescription>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto pr-2 grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="manufacturer">Manufacturer *</Label>
                      <Input
                        id="manufacturer"
                        value={newDevice.manufacturer}
                        onChange={(e) => setNewDevice({ ...newDevice, manufacturer: e.target.value })}
                        placeholder="e.g., Philips"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="model">Model *</Label>
                      <Input
                        id="model"
                        value={newDevice.model}
                        onChange={(e) => setNewDevice({ ...newDevice, model: e.target.value })}
                        placeholder="e.g., IntelliVue MX800"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="device_type">Device Type *</Label>
                    <Select
                      value={newDevice.device_type}
                      onValueChange={(value) => setNewDevice({ ...newDevice, device_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select device type" />
                      </SelectTrigger>
                      <SelectContent>
                        {DEVICE_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="serial">Serial Number</Label>
                      <Input
                        id="serial"
                        value={newDevice.serial_number}
                        onChange={(e) => setNewDevice({ ...newDevice, serial_number: e.target.value })}
                        placeholder="e.g., SN-12345"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="firmware">Firmware Version</Label>
                      <Input
                        id="firmware"
                        value={newDevice.firmware_version}
                        onChange={(e) => setNewDevice({ ...newDevice, firmware_version: e.target.value })}
                        placeholder="e.g., v2.1.0"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="udi">UDI (Unique Device Identifier)</Label>
                    <Input
                      id="udi"
                      value={newDevice.udi}
                      onChange={(e) => setNewDevice({ ...newDevice, udi: e.target.value })}
                      placeholder="e.g., (01)00884838000001"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="calibration">Last Calibration</Label>
                      <Input
                        id="calibration"
                        type="date"
                        value={newDevice.calibration_date}
                        onChange={(e) => setNewDevice({ ...newDevice, calibration_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="certificate">Certificate Expiry</Label>
                      <Input
                        id="certificate"
                        type="date"
                        value={newDevice.certificate_expiry}
                        onChange={(e) => setNewDevice({ ...newDevice, certificate_expiry: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter className="flex-shrink-0 pt-4 border-t">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleRegisterDevice}>Register Device</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Device</TableHead>
                    <TableHead className="hidden sm:table-cell">Type</TableHead>
                    <TableHead className="hidden md:table-cell">Serial #</TableHead>
                      <TableHead className="hidden lg:table-cell">Firmware</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Last Seen</TableHead>
                      <TableHead className="hidden sm:table-cell">Calibration</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                {devices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No devices registered yet
                    </TableCell>
                  </TableRow>
                ) : (
                  devices.map((device) => (
                    <TableRow key={device.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{device.manufacturer}</p>
                          <p className="text-sm text-muted-foreground">{device.model}</p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <Badge variant="outline">{device.device_type}</Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell font-mono text-sm">{device.serial_number || '-'}</TableCell>
                      <TableCell className="hidden lg:table-cell">{device.firmware_version || '-'}</TableCell>
                      <TableCell>{getStatusBadge(device.status)}</TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground">
                        {device.last_seen 
                          ? new Date(device.last_seen).toLocaleString()
                          : 'Never'}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {device.calibration_date ? (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span className={isCalibrationOverdue(device.calibration_date) ? 'text-red-600' : ''}>
                              {new Date(device.calibration_date).toLocaleDateString()}
                            </span>
                            {isCalibrationOverdue(device.calibration_date) && (
                              <AlertTriangle className="h-3 w-3 text-red-600" />
                            )}
                          </div>
                        ) : '-'}
                      </TableCell>
                      <TableCell>
                        <Select
                          value={device.status}
                          onValueChange={(value) => handleStatusChange(device.id, value as any)}
                        >
                          <SelectTrigger className="w-[130px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="online">Online</SelectItem>
                            <SelectItem value="offline">Offline</SelectItem>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DeviceRegistry;
