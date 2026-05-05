import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Upload, Wifi, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface EEGUploadSectionProps {
  onDataUploaded: (data: any) => void;
}

export const EEGUploadSection: React.FC<EEGUploadSectionProps> = ({ onDataUploaded }) => {
  const [uploadMode, setUploadMode] = useState<'manual' | 'api'>('manual');
  const [uploading, setUploading] = useState(false);
  const [sessionMetadata, setSessionMetadata] = useState({
    patientId: '',
    sessionDate: '',
    deviceType: '',
    notes: ''
  });
  const { toast } = useToast();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validExtensions = ['.edf', '.bdf', '.csv', '.txt', '.jpg', '.jpeg'];
    const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!validExtensions.includes(fileExtension)) {
      toast({
        title: "Invalid file format",
        description: "Please upload .edf, .bdf, .csv, .txt, .jpg, or .jpeg files",
        variant: "destructive"
      });
      return;
    }

    setUploading(true);
    
    // Simulate file processing
    setTimeout(() => {
      const mockData = {
        sessionId: `EEG-${Date.now()}`,
        fileName: file.name,
        fileSize: file.size,
        metadata: sessionMetadata,
        uploadTime: new Date().toISOString(),
        channels: 8,
        duration: 180 // seconds
      };
      
      onDataUploaded(mockData);
      setUploading(false);
      toast({
        title: "Upload successful",
        description: `${file.name} processed successfully`
      });
    }, 2000);
  };

  const handleAPIConnect = () => {
    setUploading(true);
    
    // Simulate API connection
    setTimeout(() => {
      const mockData = {
        sessionId: `EEG-API-${Date.now()}`,
        source: 'API Stream',
        metadata: sessionMetadata,
        uploadTime: new Date().toISOString(),
        channels: 8,
        isLiveStream: true
      };
      
      onDataUploaded(mockData);
      setUploading(false);
      toast({
        title: "API connected",
        description: "Real-time EEG data stream established"
      });
    }, 1500);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg">Data Acquisition</CardTitle>
        <CardDescription className="text-sm">
          Upload EEG files or connect to live API stream
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Upload Mode Toggle */}
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={uploadMode === 'manual' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setUploadMode('manual')}
            className="flex-1 sm:flex-initial"
          >
            <Upload className="h-4 w-4 mr-2" />
            Manual Upload
          </Button>
          <Button
            variant={uploadMode === 'api' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setUploadMode('api')}
            className="flex-1 sm:flex-initial"
          >
            <Wifi className="h-4 w-4 mr-2" />
            API Stream
          </Button>
        </div>

        {/* Metadata Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-2">
            <Label htmlFor="patientId" className="text-sm">Patient ID</Label>
            <Input
              id="patientId"
              placeholder="PT-12345"
              value={sessionMetadata.patientId}
              onChange={(e) => setSessionMetadata({ ...sessionMetadata, patientId: e.target.value })}
              className="text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sessionDate" className="text-sm">Session Date</Label>
            <Input
              id="sessionDate"
              type="date"
              value={sessionMetadata.sessionDate}
              onChange={(e) => setSessionMetadata({ ...sessionMetadata, sessionDate: e.target.value })}
              className="text-sm"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="deviceType" className="text-sm">Device Type</Label>
            <Input
              id="deviceType"
              placeholder="e.g., Muse S, NeuroSky MindWave"
              value={sessionMetadata.deviceType}
              onChange={(e) => setSessionMetadata({ ...sessionMetadata, deviceType: e.target.value })}
              className="text-sm"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="notes" className="text-sm">Session Notes</Label>
            <Textarea
              id="notes"
              placeholder="Enter any relevant session information..."
              value={sessionMetadata.notes}
              onChange={(e) => setSessionMetadata({ ...sessionMetadata, notes: e.target.value })}
              className="text-sm min-h-[80px]"
            />
          </div>
        </div>

        {/* Upload/Connect Actions */}
        {uploadMode === 'manual' ? (
          <div className="space-y-3">
            <Label htmlFor="file-upload" className="cursor-pointer">
              <div className="border-2 border-dashed rounded-lg p-6 sm:p-8 text-center hover:border-primary transition-colors">
                <Upload className="h-8 w-8 sm:h-10 sm:w-10 mx-auto mb-3 text-muted-foreground" />
                <p className="text-sm font-medium mb-1">Click to upload EEG file</p>
                <p className="text-xs text-muted-foreground">
                  Supports .edf, .bdf, .csv, .txt, .jpg, .jpeg formats
                </p>
              </div>
              <Input
                id="file-upload"
                type="file"
                accept=".edf,.bdf,.csv,.txt,.jpg,.jpeg"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
            </Label>
          </div>
        ) : (
          <Button 
            onClick={handleAPIConnect} 
            disabled={uploading}
            className="w-full"
            size="lg"
          >
            <Wifi className="h-4 w-4 mr-2" />
            {uploading ? 'Connecting...' : 'Connect to API Stream'}
          </Button>
        )}

        {uploading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
            Processing...
          </div>
        )}
      </CardContent>
    </Card>
  );
};
