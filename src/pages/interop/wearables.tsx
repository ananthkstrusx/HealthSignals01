
import React, { memo,  useState  } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertCircle, Watch, Wifi, Shield, RefreshCw, Apple } from 'lucide-react';
import { useWearables } from '@/hooks/useWearables';
import { WEARABLE_PLATFORMS, MEASUREMENT_DEVICES } from '@/data/wearablesData';
import { WearablePlatform, MeasurementDevice } from '@/types/wearables';
import WearablePlatformCard from '@/components/wearables/WearablePlatformCard';
import MeasurementDeviceCard from '@/components/wearables/MeasurementDeviceCard';
import AddDeviceForm from '@/components/wearables/AddDeviceForm';
import PlatformSettingsDialog from '@/components/wearables/PlatformSettingsDialog';
import DeviceSettingsDialog from '@/components/wearables/DeviceSettingsDialog';
import ConnectionCredentialsDialog from '@/components/wearables/ConnectionCredentialsDialog';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { InteroperabilityMobileLayout } from '@/components/interoperability/InteroperabilityMobileLayout';
import { MobileInteroperabilityTabs } from '@/components/interoperability/MobileInteroperabilityTabs';

const WearablesPage = () => {
  const { 
    loading, 
    syncing, 
    wearableConnections, 
    measurementDevices,
    connectWearablePlatform,
    disconnectWearablePlatform,
    addMeasurementDevice,
    updateMeasurementDevice,
    removeMeasurementDevice,
    syncWearableData,
    updateWearableSettings
  } = useWearables();
  
  const [selectedPlatform, setSelectedPlatform] = useState<WearablePlatform | null>(null);
  const [platformSettingsOpen, setPlatformSettingsOpen] = useState(false);
  const [platformCredentialsOpen, setPlatformCredentialsOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [deviceSettingsOpen, setDeviceSettingsOpen] = useState(false);
  const [deviceCredentialsOpen, setDeviceCredentialsOpen] = useState(false);
  
  // Handle platform connection with credentials
  const handleConnectPlatform = (platform: WearablePlatform) => {
    const platformInfo = WEARABLE_PLATFORMS.find(p => p.id === platform);
    
    if (platformInfo?.authType === 'credentials' || platformInfo?.credentials) {
      setSelectedPlatform(platform);
      setPlatformCredentialsOpen(true);
    } else {
      connectWearablePlatform(platform);
    }
  };
  
  const handleSubmitPlatformCredentials = async (credentials: Record<string, string>) => {
    if (!selectedPlatform) return false;
    return await connectWearablePlatform(selectedPlatform, { 
      autoSync: true,
      credentials // Now this property is valid in WearablePlatformSettings
    });
  };
  
  // Handle device connection with credentials
  const handleConnectDevice = (device: MeasurementDevice, deviceName: string) => {
    const deviceInfo = MEASUREMENT_DEVICES.find(d => d.id === device);
    
    if (deviceInfo?.credentials) {
      setSelectedDevice(device);
      setDeviceCredentialsOpen(true);
    } else {
      addMeasurementDevice(device, deviceName, {});
    }
  };
  
  const handleSubmitDeviceCredentials = async (credentials: Record<string, string>) => {
    if (!selectedDevice) return false;
    
    // Generate a default device name if not provided
    const deviceInfo = MEASUREMENT_DEVICES.find(d => d.id === selectedDevice);
    const deviceName = `My ${deviceInfo?.name || 'Device'}`;
    
    return await addMeasurementDevice(selectedDevice as MeasurementDevice, deviceName, {
      device_id: undefined,
      model: undefined,
      settings: {
        credentials, // Now this property is valid in MeasurementDeviceSettings
        autoConnect: true
      }
    });
  };
  
  // Handle platform disconnection
  const handleDisconnectPlatform = (platform: WearablePlatform) => {
    disconnectWearablePlatform(platform);
  };
  
  // Handle platform sync
  const handleSyncPlatform = (platform: WearablePlatform) => {
    syncWearableData(platform);
  };
  
  // Handle platform settings
  const handleOpenPlatformSettings = (platform: WearablePlatform) => {
    setSelectedPlatform(platform);
    setPlatformSettingsOpen(true);
  };
  
  // Handle device settings
  const handleOpenDeviceSettings = (deviceId: string) => {
    setSelectedDevice(deviceId);
    setDeviceSettingsOpen(true);
  };
  
  // Handle device deletion
  const handleDeleteDevice = (deviceId: string) => {
    removeMeasurementDevice(deviceId);
  };
  
  // Handle device active toggle
  const handleToggleDeviceActive = (deviceId: string, isActive: boolean) => {
    updateMeasurementDevice(deviceId, { is_active: isActive });
  };

  // Get the platform info for the selected platform
  const selectedPlatformInfo = selectedPlatform 
    ? WEARABLE_PLATFORMS.find(p => p.id === selectedPlatform) 
    : undefined;
    
  // Get the device info for the selected device
  const selectedDeviceInfo = selectedDevice && MEASUREMENT_DEVICES.find(d => d.id === selectedDevice);

  const connectedPlatformsCount = wearableConnections.filter(c => c.is_connected).length;
  const activeDevicesCount = measurementDevices.filter(d => d.is_active).length;

  const badges = [
    { label: 'Secure Connection', variant: 'default' as const, icon: Shield },
    { label: `${connectedPlatformsCount} Platforms`, variant: 'secondary' as const, icon: Wifi },
    { label: `${activeDevicesCount} Devices`, variant: 'outline' as const, icon: Watch }
  ];

  const headerActions = (
    <div className="flex flex-wrap gap-2">
      <Button asChild className="bg-gradient-to-r from-gray-900 to-gray-700 hover:from-gray-800 hover:to-gray-600 text-white min-h-[40px] touch-manipulation text-xs sm:text-sm">
        <Link to="/interop/apple-health">
          <Apple className="h-4 w-4 mr-1 sm:mr-2 flex-shrink-0" />
          <span className="hidden xs:inline">Apple</span>
        </Link>
      </Button>
      <Button asChild className="bg-gradient-to-r from-blue-500 via-red-500 to-yellow-500 hover:opacity-90 text-white min-h-[40px] touch-manipulation text-xs sm:text-sm">
        <Link to="/interop/google-health">
          <span className="font-bold mr-1">G</span>
          <span className="hidden xs:inline">Google</span>
        </Link>
      </Button>
      <Button asChild className="bg-gradient-to-r from-gray-800 to-gray-600 hover:from-gray-700 hover:to-gray-500 text-white min-h-[40px] touch-manipulation text-xs sm:text-sm">
        <Link to="/interop/oura-ring">
          <span className="hidden xs:inline">Oura Ring</span>
          <span className="xs:hidden">Oura</span>
        </Link>
      </Button>
      <Button variant="outline" asChild className="min-h-[40px] touch-manipulation text-xs sm:text-sm">
        <Link to="/health-vault/wearables-data">
          <span className="hidden sm:inline">Wearables Data</span>
          <span className="sm:hidden">Data</span>
        </Link>
      </Button>
    </div>
  );

  const wearablesContent = (
    <>
      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center p-6">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {WEARABLE_PLATFORMS.map((platform) => {
            const connection = wearableConnections.find(c => c.platform === platform.id);
            
            return (
              <WearablePlatformCard
                key={platform.id}
                platform={platform}
                connection={connection}
                onConnect={() => handleConnectPlatform(platform.id as WearablePlatform)}
                onDisconnect={() => handleDisconnectPlatform(platform.id as WearablePlatform)}
                onSync={() => handleSyncPlatform(platform.id as WearablePlatform)}
                onSettings={() => handleOpenPlatformSettings(platform.id as WearablePlatform)}
                isLoading={loading}
                isSyncing={syncing}
              />
            );
          })}
        </div>
      )}
      
      {selectedPlatform && (
        <PlatformSettingsDialog
          isOpen={platformSettingsOpen}
          platform={selectedPlatform}
          connection={wearableConnections.find(c => c.platform === selectedPlatform)}
          onClose={() => setPlatformSettingsOpen(false)}
          onSave={(settings) => updateWearableSettings(selectedPlatform, settings)}
          isLoading={loading}
        />
      )}
      
      {selectedPlatformInfo && (
        <ConnectionCredentialsDialog
          isOpen={platformCredentialsOpen}
          onClose={() => setPlatformCredentialsOpen(false)}
          onSubmit={handleSubmitPlatformCredentials}
          platformInfo={selectedPlatformInfo}
          isLoading={loading}
        />
      )}
    </>
  );

  const devicesContent = (
    <>
      <AddDeviceForm
        onAddDevice={(deviceType, deviceName, deviceInfo) => {
          // Fix the signature to match expected type
          if (deviceInfo) {
            return addMeasurementDevice(deviceType, deviceName, deviceInfo);
          } else {
            return addMeasurementDevice(deviceType, deviceName, {});
          }
        }}
        isLoading={loading}
      />
      
      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center p-6">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : measurementDevices.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-6 text-center">
            <p className="text-muted-foreground mb-2">No measurement devices added yet</p>
            <p className="text-sm text-muted-foreground">Add a device using the button above to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {measurementDevices.map((device) => {
            const deviceInfo = MEASUREMENT_DEVICES.find(d => d.id === device.device_type) || MEASUREMENT_DEVICES.find(d => d.id === 'other')!;
            
            return (
              <MeasurementDeviceCard
                key={device.id}
                device={device}
                deviceInfo={deviceInfo}
                onSettings={() => handleOpenDeviceSettings(device.id)}
                onDelete={() => handleDeleteDevice(device.id)}
                onToggleActive={(isActive) => handleToggleDeviceActive(device.id, isActive)}
                isLoading={loading}
              />
            );
          })}
        </div>
      )}
      
      {selectedDevice && (
        <DeviceSettingsDialog
          isOpen={deviceSettingsOpen}
          device={measurementDevices.find(d => d.id === selectedDevice)!}
          onClose={() => setDeviceSettingsOpen(false)}
          onSave={updateMeasurementDevice}
          isLoading={loading}
        />
      )}
      
      {selectedDeviceInfo && (
        <ConnectionCredentialsDialog
          isOpen={deviceCredentialsOpen}
          onClose={() => setDeviceCredentialsOpen(false)}
          onSubmit={handleSubmitDeviceCredentials}
          deviceInfo={selectedDeviceInfo}
          isLoading={loading}
        />
      )}
    </>
  );

  const tabs = [
    {
      value: 'wearables',
      label: 'Health Platforms',
      icon: Wifi,
      content: wearablesContent,
      badge: connectedPlatformsCount > 0 ? String(connectedPlatformsCount) : undefined
    },
    {
      value: 'devices',
      label: 'Measurement Devices',
      icon: Watch,
      content: devicesContent,
      badge: activeDevicesCount > 0 ? String(activeDevicesCount) : undefined
    }
  ];

  return (
    <InteroperabilityMobileLayout
      title="Wearables & Devices"
      description="Connect and manage your health tracking devices and wearable platforms for comprehensive health data integration"
      icon={Watch}
      badges={badges}
      headerActions={headerActions}
    >
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Integration Information</AlertTitle>
        <AlertDescription>
          Connect your wearable devices and health platforms to automatically sync your health data.
          Your data is securely stored and only accessible to you and your authorized healthcare providers.
        </AlertDescription>
      </Alert>
      
      <MobileInteroperabilityTabs
        tabs={tabs}
        defaultValue="wearables"
        variant="default"
      />
    </InteroperabilityMobileLayout>
  );
};

export default WearablesPage;
