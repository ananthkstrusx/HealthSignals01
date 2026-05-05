import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Camera, Plus, Trash2, Settings, Eye, Clock, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface CameraConfig {
  id?: string;
  camera_id: string;
  name: string;
  location: string;
  area_type: string;
  stream_url?: string;
  status: string;
  metadata?: {
    brand?: string;
    model?: string;
    cameraType?: 'hd' | '4k';
    resolution?: string;
    fps?: number;
    protocol?: string;
    onvif_endpoint?: string;
    ptz_control?: boolean;
    vendor_api?: string;
    integration_notes?: string;
  };
  is_bedroom: boolean;
}

// Compatible camera models organized by brand
const CAMERA_MODELS = {
  'Axis Communications': {
    brand: 'Axis Communications',
    models: [
      {
        value: 'axis_q6075_e',
        label: 'Axis Q6075-E (Outdoor/Rugged)',
        specs: {
          resolution: '1920x1080',
          fps: 60,
          zoom: '40×',
          features: 'Lightfinder 2.0, IP66',
          protocol: 'ONVIF S/G/T + VAPIX',
          rtsp: 'rtsp://<ip>/axis-media/media.amp',
          vendor_api: 'VAPIX',
          use_case: 'Outdoor monitoring, parking lots, campuses',
        },
      },
      {
        value: 'axis_q6075',
        label: 'Axis Q6075 (Indoor/Semi-outdoor)',
        specs: {
          resolution: '1920x1080',
          fps: 60,
          zoom: '40×',
          features: 'PTZ presets, low light',
          protocol: 'ONVIF S/G/T + VAPIX',
          rtsp: 'rtsp://<ip>/axis-media/media.amp',
          vendor_api: 'VAPIX',
          use_case: 'Malls, hospitals, clinics, offices',
        },
      },
      {
        value: 'axis_q6225_le',
        label: 'Axis Q6225-LE (Long-Range)',
        specs: {
          resolution: '1920x1080',
          fps: 30,
          zoom: '31×',
          features: 'Long-range IR, weatherproof',
          protocol: 'ONVIF S/G/T + VAPIX',
          rtsp: 'rtsp://<ip>/axis-media/media.amp',
          vendor_api: 'VAPIX',
          use_case: 'Street-level, campuses, airports',
        },
      },
    ],
  },
  'Hanwha Vision (Wisenet)': {
    brand: 'Hanwha Vision',
    models: [
      {
        value: 'hanwha_xnp_6120hw',
        label: 'Hanwha XNP-6120HW',
        specs: {
          resolution: '1920x1080',
          fps: 60,
          zoom: '12×',
          features: 'IP66/IK10, SD recording',
          protocol: 'ONVIF S/G/T + SUNAPI',
          rtsp: 'rtsp://<ip>/profile1',
          vendor_api: 'SUNAPI',
          use_case: 'General purpose, excellent SpectraSense stability',
        },
      },
      {
        value: 'hanwha_qnp_6320h',
        label: 'Hanwha QNP-6320H (32× zoom)',
        specs: {
          resolution: '1920x1080',
          fps: 60,
          zoom: '32×',
          features: 'Long-range, outdoor',
          protocol: 'ONVIF S/G/T + SUNAPI',
          rtsp: 'rtsp://<ip>/profile1',
          vendor_api: 'SUNAPI',
          use_case: 'Distance monitoring, large facilities',
        },
      },
      {
        value: 'hanwha_xnp_c9303rw',
        label: 'Hanwha XNP-C9303RW (4K)',
        specs: {
          resolution: '3840x2160',
          fps: 30,
          zoom: '30×',
          features: '4K, IR, wiper, heater',
          protocol: 'ONVIF S/G/T + SUNAPI',
          rtsp: 'rtsp://<ip>/profile1',
          vendor_api: 'SUNAPI',
          use_case: 'Heavy outdoor use, high detail capture',
        },
      },
      {
        value: 'hanwha_xnp_6400',
        label: 'Hanwha XNP-6400 (40× zoom)',
        specs: {
          resolution: '1920x1080',
          fps: 60,
          zoom: '40×',
          features: 'Ultra long-range',
          protocol: 'ONVIF S/G/T + SUNAPI',
          rtsp: 'rtsp://<ip>/profile1',
          vendor_api: 'SUNAPI',
          use_case: 'Maximum range monitoring',
        },
      },
    ],
  },
  'Bosch Security': {
    brand: 'Bosch',
    models: [
      {
        value: 'bosch_ndp_5522_z30',
        label: 'Bosch NDP-5522-Z30',
        specs: {
          resolution: '1920x1080',
          fps: 30,
          zoom: '30×',
          features: 'Starlight sensor, noise suppression',
          protocol: 'ONVIF S/G/T',
          rtsp: 'rtsp://<ip>/video',
          vendor_api: 'Bosch Camera API',
          use_case: 'Low-light environments, clean SpectraSense signals',
        },
      },
    ],
  },
};

interface CameraManagementProps {
  onCameraAdded?: () => void;
}

export function CameraManagement({ onCameraAdded }: CameraManagementProps) {
  const { user } = useAuth();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [cameras, setCameras] = useState<CameraConfig[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [showIntegrationConfig, setShowIntegrationConfig] = useState(false);
  
  const [newCamera, setNewCamera] = useState<CameraConfig>({
    camera_id: '',
    name: '',
    location: '',
    area_type: 'common_area',
    stream_url: '',
    status: 'inactive',
    is_bedroom: false,
    metadata: {
      cameraType: 'hd',
      resolution: '1920x1080',
      fps: 30,
      protocol: 'RTSP',
      ptz_control: false,
    },
  });

  const areaTypes = [
    { value: 'common_area', label: 'Common Area' },
    { value: 'hallway', label: 'Hallway' },
    { value: 'dining', label: 'Dining Area' },
    { value: 'recreation', label: 'Recreation Room' },
    { value: 'kitchen', label: 'Kitchen' },
    { value: 'entrance', label: 'Entrance' },
    { value: 'garden', label: 'Garden/Outdoor' },
    { value: 'other', label: 'Other' },
  ];

  React.useEffect(() => {
    loadCameras();
  }, [user]);

  const loadCameras = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('cameras')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCameras((data || []) as CameraConfig[]);
    } catch (error) {
      console.error('Error loading cameras:', error);
      toast.error('Failed to load cameras');
    }
  };

  const handleAddCamera = async () => {
    if (!user) {
      toast.error('You must be logged in to add cameras');
      return;
    }

    if (!newCamera.camera_id || !newCamera.name || !newCamera.location) {
      toast.error('Please fill in all required fields');
      return;
    }

    // Prevent adding bedroom cameras
    if (newCamera.is_bedroom) {
      toast.error('Bedroom cameras are not allowed for privacy reasons');
      return;
    }

    setIsLoading(true);
    try {
      // Check if camera_id already exists
      const { data: existingCamera } = await supabase
        .from('cameras')
        .select('camera_id')
        .eq('camera_id', newCamera.camera_id)
        .eq('user_id', user.id)
        .single();

      if (existingCamera) {
        toast.error(`Camera ID "${newCamera.camera_id}" already exists. Please use a unique ID.`);
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('cameras')
        .insert([{
          user_id: user.id,
          camera_id: newCamera.camera_id,
          name: newCamera.name,
          location: newCamera.location,
          area_type: newCamera.area_type,
          stream_url: newCamera.stream_url || null,
          status: 'inactive',
          is_bedroom: false,
          metadata: newCamera.metadata || {
            cameraType: 'hd',
            resolution: '1920x1080',
            fps: 30,
          },
        }])
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new Error(`Camera ID "${newCamera.camera_id}" is already in use. Please choose a different ID.`);
        }
        throw error;
      }

      toast.success('Camera added successfully');
      setCameras([data as CameraConfig, ...cameras]);
      setIsAddDialogOpen(false);
      setSelectedBrand('');
      setSelectedModel('');
      setShowIntegrationConfig(false);
      setNewCamera({
        camera_id: '',
        name: '',
        location: '',
        area_type: 'common_area',
        stream_url: '',
        status: 'inactive',
        is_bedroom: false,
        metadata: {
          cameraType: 'hd',
          resolution: '1920x1080',
          fps: 30,
          protocol: 'RTSP',
          ptz_control: false,
        },
      });
      
      if (onCameraAdded) onCameraAdded();
    } catch (error: any) {
      console.error('Error adding camera:', error);
      toast.error(error.message || 'Failed to add camera');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteCamera = async (cameraId: string) => {
    if (!confirm('Are you sure you want to remove this camera?')) return;

    try {
      const { error } = await supabase
        .from('cameras')
        .delete()
        .eq('id', cameraId);

      if (error) throw error;

      setCameras(cameras.filter(c => c.id !== cameraId));
      toast.success('Camera removed successfully');
    } catch (error) {
      console.error('Error deleting camera:', error);
      toast.error('Failed to remove camera');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-gray-500';
      case 'error': return 'bg-red-500';
      case 'maintenance': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Camera Management</h2>
          <p className="text-muted-foreground">Configure and manage camera zones</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Add Camera
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Camera</DialogTitle>
              <DialogDescription>
                Configure a Forecura-compatible camera for monitoring. Bedroom cameras are not allowed.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* Camera Brand & Model Selection */}
              <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950 p-4 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-900 dark:text-blue-100">
                  <Camera className="h-4 w-4" />
                  Forecura-Compatible Camera Selection
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="camera-brand">Camera Brand *</Label>
                  <Select
                    value={selectedBrand}
                    onValueChange={(value) => {
                      setSelectedBrand(value);
                      setSelectedModel('');
                      setShowIntegrationConfig(false);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select camera brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(CAMERA_MODELS).map((brand) => (
                        <SelectItem key={brand} value={brand}>
                          {brand}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedBrand && (
                  <div className="space-y-2">
                    <Label htmlFor="camera-model">Camera Model *</Label>
                    <Select
                      value={selectedModel}
                      onValueChange={(value) => {
                        setSelectedModel(value);
                        const brand = CAMERA_MODELS[selectedBrand as keyof typeof CAMERA_MODELS];
                        const model = brand?.models.find(m => m.value === value);
                        if (model) {
                          setNewCamera({
                            ...newCamera,
                            metadata: {
                              ...newCamera.metadata,
                              brand: selectedBrand,
                              model: model.label,
                              resolution: model.specs.resolution,
                              fps: parseInt(model.specs.fps.toString()),
                              cameraType: model.specs.resolution.includes('3840') ? '4k' : 'hd',
                              protocol: model.specs.protocol,
                              vendor_api: model.specs.vendor_api,
                              ptz_control: true,
                              integration_notes: `${model.specs.features} | ${model.specs.use_case}`,
                            },
                          });
                          setShowIntegrationConfig(true);
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select camera model" />
                      </SelectTrigger>
                      <SelectContent>
                        {CAMERA_MODELS[selectedBrand as keyof typeof CAMERA_MODELS]?.models.map((model) => (
                          <SelectItem key={model.value} value={model.value}>
                            <div className="flex flex-col">
                              <span>{model.label}</span>
                              <span className="text-xs text-muted-foreground">
                                {model.specs.resolution} @ {model.specs.fps}fps | {model.specs.zoom}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {selectedModel && (
                  <div className="text-xs bg-white dark:bg-slate-900 p-3 rounded border">
                    {(() => {
                      const brand = CAMERA_MODELS[selectedBrand as keyof typeof CAMERA_MODELS];
                      const model = brand?.models.find(m => m.value === selectedModel);
                      return model ? (
                        <div className="space-y-1">
                          <div><span className="font-semibold">Features:</span> {model.specs.features}</div>
                          <div><span className="font-semibold">Protocol:</span> {model.specs.protocol}</div>
                          <div><span className="font-semibold">RTSP:</span> <code className="text-xs">{model.specs.rtsp}</code></div>
                          <div><span className="font-semibold">API:</span> {model.specs.vendor_api}</div>
                          <div><span className="font-semibold">Use Case:</span> {model.specs.use_case}</div>
                        </div>
                      ) : null;
                    })()}
                  </div>
                )}
              </div>

              {/* Basic Configuration */}
              <div className="space-y-2">
                <Label htmlFor="camera-id">Camera ID *</Label>
                <Input
                  id="camera-id"
                  placeholder="e.g., CAM-001 or axis_q6075_e_01"
                  value={newCamera.camera_id}
                  onChange={(e) => setNewCamera({ ...newCamera, camera_id: e.target.value })}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="camera-name">Camera Name *</Label>
                <Input
                  id="camera-name"
                  placeholder="e.g., Common Area 1"
                  value={newCamera.name}
                  onChange={(e) => setNewCamera({ ...newCamera, name: e.target.value })}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  placeholder="e.g., Main Hallway"
                  value={newCamera.location}
                  onChange={(e) => setNewCamera({ ...newCamera, location: e.target.value })}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="area-type">Area Type *</Label>
                <Select
                  value={newCamera.area_type}
                  onValueChange={(value) => setNewCamera({ ...newCamera, area_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {areaTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Integration Configuration */}
              {showIntegrationConfig && (
                <div className="rounded-lg border border-green-200 bg-green-50 dark:bg-green-950 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-green-900 dark:text-green-100">
                    <Settings className="h-4 w-4" />
                    API Integration Configuration
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="stream-url">RTSP Stream URL *</Label>
                    <Input
                      id="stream-url"
                      placeholder={newCamera.metadata?.protocol?.includes('rtsp') ? 'rtsp://<username>:<password>@<ip>/stream' : 'Enter stream URL'}
                      value={newCamera.stream_url}
                      onChange={(e) => setNewCamera({ ...newCamera, stream_url: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Credentials will be securely stored. API keys can be added via Supabase Secrets.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="onvif-endpoint">ONVIF Endpoint (Optional)</Label>
                    <Input
                      id="onvif-endpoint"
                      placeholder="http://<camera-ip>/onvif/device_service"
                      onChange={(e) => setNewCamera({
                        ...newCamera,
                        metadata: {
                          ...newCamera.metadata,
                          onvif_endpoint: e.target.value,
                        },
                      })}
                    />
                  </div>

                  <div className="text-xs bg-white dark:bg-slate-900 p-3 rounded border space-y-1">
                    <div className="font-semibold mb-2">Expected API Payload for Forecura:</div>
                    <pre className="text-xs overflow-x-auto">{JSON.stringify({
                      camera_id: newCamera.camera_id || 'camera_id',
                      model: newCamera.metadata?.model || 'Model Name',
                      protocol: 'RTSP',
                      onvif_endpoint: 'http://<ip>/onvif/device_service',
                      fps: newCamera.metadata?.fps || 30,
                      resolution: newCamera.metadata?.resolution || '1920x1080',
                      ptz_control: true,
                      vendor_api: newCamera.metadata?.vendor_api || 'API_NAME',
                    }, null, 2)}</pre>
                  </div>
                </div>
              )}
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3">
                <div className="flex gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0" />
                  <div className="text-sm text-yellow-800">
                    <p className="font-semibold">Privacy Notice</p>
                    <p>Bedroom cameras are not permitted. Only common areas can be monitored.</p>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddCamera} disabled={isLoading}>
                {isLoading ? 'Adding...' : 'Add Camera'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Camera List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {cameras.map((camera) => (
          <Card key={camera.id} className="relative overflow-hidden">
            <div className={`absolute top-0 left-0 w-2 h-full ${getStatusColor(camera.status)}`} />
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{camera.name}</CardTitle>
                <Badge variant={camera.status === 'active' ? 'default' : 'secondary'}>
                  {camera.status.toUpperCase()}
                </Badge>
              </div>
              <CardDescription>{camera.location}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Camera ID:</span>
                  <span className="font-mono text-xs">{camera.camera_id}</span>
                </div>
                {camera.metadata?.brand && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Brand:</span>
                    <span className="text-xs font-semibold">{camera.metadata.brand}</span>
                  </div>
                )}
                {camera.metadata?.model && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Model:</span>
                    <span className="text-xs">{camera.metadata.model}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Area Type:</span>
                  <span className="capitalize">{camera.area_type.replace('_', ' ')}</span>
                </div>
                {camera.metadata?.resolution && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Resolution:</span>
                    <span className="text-xs">{camera.metadata.resolution} @ {camera.metadata.fps || 30}fps</span>
                  </div>
                )}
                {camera.metadata?.protocol && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Protocol:</span>
                    <Badge variant="outline" className="text-xs">{camera.metadata.protocol}</Badge>
                  </div>
                )}
                {camera.stream_url && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Stream:</span>
                    <span className="text-xs text-green-600">Configured</span>
                  </div>
                )}
              </div>
              
              <div className="flex gap-2 pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => toast.info('Camera settings coming soon')}
                >
                  <Settings className="h-3 w-3 mr-1" />
                  Settings
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleDeleteCamera(camera.id!)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {cameras.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Camera className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center mb-4">
                No cameras configured yet. Add your first camera to start monitoring.
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Add Your First Camera
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
