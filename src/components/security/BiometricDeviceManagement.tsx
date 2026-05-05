import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Smartphone, Tablet, Monitor, Fingerprint, Eye, Scan, Trash2, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface BiometricDevice {
  id: string;
  device_name: string;
  device_type: 'mobile' | 'tablet' | 'desktop';
  biometric_type: 'fingerprint' | 'face' | 'iris';
  platform?: string;
  device_id: string;
  user_agent?: string;
  last_used_at: string;
  enabled_at: string;
}

const BiometricDeviceManagement: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [devices, setDevices] = useState<BiometricDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [deviceToDelete, setDeviceToDelete] = useState<string | null>(null);

  useEffect(() => {
    fetchDevices();
  }, [user]);

  const fetchDevices = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('biometric_devices' as any)
        .select('*')
        .eq('user_id', user.id)
        .order('last_used_at', { ascending: false });

      if (error) throw error;
      setDevices((data as any) || []);
    } catch (error) {
      console.error('Error fetching biometric devices:', error);
      toast({
        title: "Error",
        description: "Failed to load biometric devices",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDevice = async (deviceId: string) => {
    try {
      const { data, error } = await supabase
        .from('biometric_devices' as any)
        .delete()
        .eq('id', deviceId)
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({
        title: "Device Removed",
        description: "Biometric authentication has been disabled for this device"
      });

      await fetchDevices();
    } catch (error) {
      console.error('Error deleting device:', error);
      toast({
        title: "Error",
        description: "Failed to remove device",
        variant: "destructive"
      });
    } finally {
      setDeviceToDelete(null);
    }
  };

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case 'mobile':
        return <Smartphone className="h-4 w-4" />;
      case 'tablet':
        return <Tablet className="h-4 w-4" />;
      case 'desktop':
        return <Monitor className="h-4 w-4" />;
      default:
        return <Monitor className="h-4 w-4" />;
    }
  };

  const getBiometricIcon = (biometricType: string) => {
    switch (biometricType) {
      case 'fingerprint':
        return <Fingerprint className="h-4 w-4" />;
      case 'face':
        return <Scan className="h-4 w-4" />;
      case 'iris':
        return <Eye className="h-4 w-4" />;
      default:
        return <Fingerprint className="h-4 w-4" />;
    }
  };

  const getBiometricLabel = (biometricType: string, platform?: string, deviceName?: string) => {
    // Determine the actual biometric type based on device
    const isIOSDevice = deviceName?.includes('iOS') || deviceName?.includes('iPad') || deviceName?.includes('iPhone');
    const isAndroidDevice = deviceName?.includes('Android');
    const isWindowsDevice = deviceName?.includes('Windows');
    
    switch (biometricType) {
      case 'fingerprint':
        if (isIOSDevice) return 'Touch ID or Face ID';
        if (isAndroidDevice) return 'Fingerprint or Face';
        return 'Fingerprint';
      case 'face':
        if (isIOSDevice) return 'Face ID or Touch ID';
        if (isWindowsDevice) return 'Windows Hello';
        if (isAndroidDevice) return 'Face or PIN';
        return 'Face Recognition';
      case 'iris':
        return 'Iris Scan';
      default:
        return biometricType;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Biometric Devices</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center min-h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Fingerprint className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" />
            Biometric Devices
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Manage devices with biometric authentication enabled
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6">
          {devices.length === 0 ? (
            <div className="text-center py-6 sm:py-8 text-muted-foreground">
              <Fingerprint className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 opacity-50" />
              <p className="text-sm">No devices with biometric authentication enabled</p>
              <p className="text-xs sm:text-sm mt-2">Enable biometric login in settings to see devices here</p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="block sm:hidden space-y-3">
                {devices.map((device) => (
                  <div key={device.id} className="p-3 border rounded-lg space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {getDeviceIcon(device.device_type)}
                        <div>
                          <div className="font-medium text-sm">{device.device_name}</div>
                          <div className="text-xs text-muted-foreground capitalize">
                            {device.device_type}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeviceToDelete(device.id)}
                        className="text-destructive hover:text-destructive h-8 w-8 p-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary" className="flex items-center gap-1 text-[10px]">
                        {getBiometricIcon(device.biometric_type)}
                        <span>{getBiometricLabel(device.biometric_type, device.platform, device.device_name)}</span>
                      </Badge>
                      <Badge variant="outline" className="capitalize text-[10px]">
                        {device.platform || 'Unknown'}
                      </Badge>
                    </div>
                    
                    <div className="flex flex-wrap gap-3 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        Last: {format(new Date(device.last_used_at), 'MMM dd, HH:mm')}
                      </span>
                      <span>
                        Enabled: {format(new Date(device.enabled_at), 'MMM dd, yyyy')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Desktop Table View */}
              <div className="hidden sm:block rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Device</TableHead>
                      <TableHead className="text-xs">Biometric Type</TableHead>
                      <TableHead className="text-xs">Platform</TableHead>
                      <TableHead className="text-xs">Last Used</TableHead>
                      <TableHead className="text-xs">Enabled Since</TableHead>
                      <TableHead className="text-right text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {devices.map((device) => (
                      <TableRow key={device.id}>
                        <TableCell className="py-2">
                          <div className="flex items-center gap-2">
                            {getDeviceIcon(device.device_type)}
                            <div>
                              <div className="font-medium text-sm">{device.device_name}</div>
                              <div className="text-xs text-muted-foreground capitalize">
                                {device.device_type}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-2">
                          <Badge variant="secondary" className="flex items-center gap-1 w-fit text-xs">
                            {getBiometricIcon(device.biometric_type)}
                            <span>{getBiometricLabel(device.biometric_type, device.platform, device.device_name)}</span>
                          </Badge>
                        </TableCell>
                        <TableCell className="py-2">
                          <Badge variant="outline" className="capitalize text-xs">
                            {device.platform || 'Unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-2">
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs">
                              {format(new Date(device.last_used_at), 'MMM dd, yyyy HH:mm')}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-2">
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(device.enabled_at), 'MMM dd, yyyy')}
                          </span>
                        </TableCell>
                        <TableCell className="text-right py-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeviceToDelete(device.id)}
                            className="text-destructive hover:text-destructive h-8 w-8 p-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deviceToDelete} onOpenChange={() => setDeviceToDelete(null)}>
        <AlertDialogContent className="max-w-[90vw] sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base sm:text-lg">Remove Biometric Device?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs sm:text-sm">
              This will disable biometric authentication for this device. You'll need to use your password to log in on this device.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <AlertDialogCancel className="w-full sm:w-auto min-h-[44px]">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deviceToDelete && handleDeleteDevice(deviceToDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 w-full sm:w-auto min-h-[44px]"
            >
              Remove Device
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default BiometricDeviceManagement;
