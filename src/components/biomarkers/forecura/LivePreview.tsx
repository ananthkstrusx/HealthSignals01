import React, { useEffect, useRef, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { Play, Square, Camera } from "lucide-react";

import { useToast } from "@/hooks/use-toast";

import { useUnifiedCamera } from "@/camera/useUnifiedCamera";

interface LivePreviewProps {
  onScanStart?: () => void;
  onScanStop?: () => void;
}

const LivePreview: React.FC<LivePreviewProps> = ({
  onScanStart,
  onScanStop
}) => {

  const {
    stream,
    isActive,
    startCamera,
    stopCamera
  } = useUnifiedCamera();

  const [isScanning, setIsScanning] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);

  const { toast } = useToast();

  useEffect(() => {

    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }

  }, [stream]);

  const handleStartScan = async () => {

    try {

      await startCamera();

      setIsScanning(true);

      onScanStart?.();

      toast({
        title: "Scan Started",
        description:
          "Spectral scanning and agentic analysis initiated"
      });

    } catch (error) {

      console.error("Failed to start scan:", error);

      toast({
        title: "Error",
        description: "Failed to start camera",
        variant: "destructive"
      });

    }

  };

  const handleStopScan = () => {

    stopCamera();

    setIsScanning(false);

    onScanStop?.();

    toast({
      title: "Scan Stopped",
      description: "Spectral scanning completed"
    });

  };

  return (
    <Card className="w-full max-w-md">

      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          Live Preview
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">

        <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">

          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />

          {!stream && (
            <div className="absolute inset-0 flex items-center justify-center text-gray-400">
              Camera Preview
            </div>
          )}

        </div>

        <div className="flex justify-center gap-2">

          {!isScanning ? (
            <Button
              onClick={handleStartScan}
              className="flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              Start Scan
            </Button>
          ) : (
            <Button
              onClick={handleStopScan}
              variant="destructive"
              className="flex items-center gap-2"
            >
              <Square className="h-4 w-4" />
              Stop Scan
            </Button>
          )}

        </div>

        <div className="text-xs text-muted-foreground text-center">
          Camera Status: {isActive ? "Active" : "Inactive"}
        </div>

      </CardContent>

    </Card>
  );
};

export default LivePreview;
