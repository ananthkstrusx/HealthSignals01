import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WoundCameraCapture } from '@/components/wound-management/WoundCameraCapture';
import { useToast } from '@/hooks/use-toast';

const WoundCapturePage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  const handleCapture = async (imageData: string, metadata: any) => {
    setIsUploading(true);
    
    try {
      // TODO: Implement actual upload to Supabase storage
      // TODO: Call edge function for QC
      // TODO: Trigger AI inference
      
      // Simulate processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast({
        title: 'Image captured successfully',
        description: 'Processing AI analysis...',
      });
      
      // Navigate to results (mock session ID)
      navigate('/wound-management/session/mock-session-1');
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  if (showCamera) {
    return (
      <WoundCameraCapture
        onCapture={handleCapture}
        onCancel={() => setShowCamera(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/ai-wound-management')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Capture Wound Image</h1>
            <p className="text-sm text-muted-foreground">
              Choose how to capture the wound image
            </p>
          </div>
        </div>

        {/* Capture Options */}
        <div className="grid gap-4">
          <button
            onClick={() => setShowCamera(true)}
            className="p-6 border-2 border-dashed rounded-lg hover:bg-accent transition-colors text-left"
          >
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Upload className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Use Camera</h3>
                <p className="text-sm text-muted-foreground">
                  Capture a new image using your device camera with guided positioning
                </p>
              </div>
            </div>
          </button>

          <button
            disabled
            className="p-6 border-2 border-dashed rounded-lg opacity-50 cursor-not-allowed text-left"
          >
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <Upload className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Upload Image</h3>
                <p className="text-sm text-muted-foreground">
                  Upload an existing image from your device (Coming soon)
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* Best Practices */}
        <div className="bg-muted p-6 rounded-lg space-y-3">
          <h3 className="font-semibold">Best Practices for Capture</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span>Hold device 30-40 cm away from the wound</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span>Ensure good lighting without shadows or glare</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span>Place a measurement marker (ruler or QR sticker) near the wound</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span>Keep the camera parallel to the wound surface</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span>Avoid motion blur - hold device steady</span>
            </li>
          </ul>
        </div>
      </div>

      {isUploading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background p-6 rounded-lg shadow-lg text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-primary" />
            <p className="font-medium">Processing image...</p>
            <p className="text-sm text-muted-foreground mt-1">This may take a moment</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default WoundCapturePage;
