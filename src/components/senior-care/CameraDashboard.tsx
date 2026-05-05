import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Camera, AlertTriangle, CheckCircle, Video, Eye, Shield, Clock, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { CameraManagement } from './CameraManagement';
import { CameraManagementService } from '@/services/cameraManagementService';
import { useAuth } from '@/contexts/AuthContext';

interface CameraFeed {
  id: number;
  name: string;
  location: string;
  status: 'active' | 'inactive' | 'alert';
  lastDetection: string;
  metrics: {
    heartRate?: number;
    respiratoryRate?: number;
    alertLevel: 'normal' | 'warning' | 'critical';
  };
}

export function CameraDashboard() {
  const { user } = useAuth();
  const [cameras, setCameras] = useState<CameraFeed[]>([]);
  const [activeTab, setActiveTab] = useState('monitoring');

  useEffect(() => {
    loadCameras();
  }, [user]);

  const loadCameras = async () => {
    if (!user) return;
    
    try {
      const cameraConfigs = await CameraManagementService.getCameras(user.id);
      // Map to CameraFeed format with simulated metrics
      const feeds: CameraFeed[] = cameraConfigs.map((config, index) => ({
        id: index + 1,
        name: config.name,
        location: config.location,
        status: config.status as 'active' | 'inactive' | 'alert',
        lastDetection: config.status === 'active' ? `${Math.floor(Math.random() * 10) + 1} minutes ago` : 'N/A',
        metrics: {
          heartRate: config.status === 'active' ? 65 + Math.floor(Math.random() * 20) : undefined,
          respiratoryRate: config.status === 'active' ? 14 + Math.floor(Math.random() * 6) : undefined,
          alertLevel: config.status === 'active' ? 'normal' : 'warning',
        },
      }));
      setCameras(feeds);
    } catch (error) {
      console.error('Error loading cameras:', error);
    }
  };

  const [dataRetention] = useState({
    currentDays: 45,
    maxDays: 60,
    storageUsed: 75,
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-gray-500';
      case 'alert': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getAlertLevelColor = (level: string) => {
    switch (level) {
      case 'normal': return 'text-green-500';
      case 'warning': return 'text-yellow-500';
      case 'critical': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const handleViewFeed = (cameraId: number) => {
    toast.info('Opening live camera feed...');
  };

  const handleDownloadData = (cameraId: number) => {
    toast.success('Preparing anonymized metrics for download...');
  };

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
      <TabsList>
        <TabsTrigger value="monitoring" className="gap-2">
          <Video className="h-4 w-4" />
          Live Monitoring
        </TabsTrigger>
        <TabsTrigger value="management" className="gap-2">
          <Settings className="h-4 w-4" />
          Camera Management
        </TabsTrigger>
      </TabsList>

      <TabsContent value="monitoring" className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Active Cameras</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-primary">
              {cameras.filter(c => c.status === 'active').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Alert Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-green-500">
              {cameras.filter(c => c.metrics.alertLevel === 'normal').length}/{cameras.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Data Retention</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-primary">
              {dataRetention.currentDays}d
            </div>
            <p className="text-sm text-muted-foreground">/ {dataRetention.maxDays} days</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Storage Used</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-primary">
              {dataRetention.storageUsed}%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Privacy & Consent Notice */}
      <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
            <Shield className="h-5 w-5" />
            Privacy & Consent
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
              <span>All monitored zones have active consent from residents</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
              <span>Facial data is anonymized at the edge before transmission</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
              <span>60-day rolling data retention policy active</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Camera Feeds */}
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
            <CardContent className="space-y-4">
              {/* Video Placeholder */}
              <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                <Video className="h-12 w-12 text-muted-foreground" />
              </div>

              {/* Metrics */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Heart Rate:</span>
                  <span className={`font-semibold ${getAlertLevelColor(camera.metrics.alertLevel)}`}>
                    {camera.metrics.heartRate} bpm
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Respiratory Rate:</span>
                  <span className={`font-semibold ${getAlertLevelColor(camera.metrics.alertLevel)}`}>
                    {camera.metrics.respiratoryRate} br/min
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Last Detection:</span>
                  <span className="font-semibold">{camera.lastDetection}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={() => handleViewFeed(camera.id)}
                >
                  <Eye className="h-3 w-3" />
                  View Live
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={() => handleDownloadData(camera.id)}
                >
                  <Clock className="h-3 w-3" />
                  Export
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edge Processing Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Edge Processing Pipeline
          </CardTitle>
          <CardDescription>Real-time data processing at camera nodes</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">SpectraSense Analysis</h4>
              <p className="text-sm text-muted-foreground">
                Contactless heart rate and respiratory monitoring using optical sensors
              </p>
            </div>
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">Gait Detection</h4>
              <p className="text-sm text-muted-foreground">
                Motion analysis for fall risk and mobility assessment
              </p>
            </div>
            <div className="p-4 border rounded-lg">
              <h4 className="font-semibold mb-2">Facial Anonymization</h4>
              <p className="text-sm text-muted-foreground">
                Privacy-preserving emotion and cognitive state analysis
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      </TabsContent>

      <TabsContent value="management">
        <CameraManagement onCameraAdded={loadCameras} />
      </TabsContent>
    </Tabs>
  );
}
